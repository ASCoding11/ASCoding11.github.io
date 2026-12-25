// The shared engine tools for high-end 3D games: physics, paths and crowds, level of detail, noise and effects.
// Load after three.js:  <script src="/lib/engine/engine.js"></script>
//
//   const { Jolt, Recast, Meshopt, FastNoiseLite, effekseer } = await Engine.load('jolt', 'recast', 'meshopt', 'noise', 'effekseer');
//
// Nothing downloads until load() asks for it, so name only what the game uses. How to use each one, and what it
// costs: .claude/skills/engine-tools/SKILL.md. Where the files come from: _docs/site/engine-tools.md.
(function () {
  'use strict';
  const base = new URL('.', document.currentScript.src).href;
  const got = {};

  const tools = {
    jolt: async () => ({ Jolt: await (await import(base + 'jolt/jolt-physics.wasm.js')).default({ locateFile: (f) => base + 'jolt/' + f }) }),
    recast: async () => {
      const Recast = await import(base + 'recast/recast.min.js');
      await Recast.init();
      return { Recast };
    },
    meshopt: async () => {
      const Meshopt = await import(base + 'meshopt/meshopt.min.js');
      await Promise.all(Object.values(Meshopt).map((m) => m.ready));
      return { Meshopt };
    },
    noise: async () => ({ FastNoiseLite: (await import(base + 'noise/fastnoise.min.js')).default }),
    effekseer: () => new Promise((ok, fail) => {
      const s = document.createElement('script');
      s.src = base + 'effekseer/effekseer.js';
      s.onload = () => window.effekseer.initRuntime(base + 'effekseer/effekseer.wasm', () => ok({ effekseer: window.effekseer }), () => fail(new Error('effekseer.wasm did not load')));
      s.onerror = () => fail(new Error('effekseer.js did not load'));
      document.head.appendChild(s);
    }),
  };

  // A tool that failed (school Wi-Fi) is forgotten, so calling load() again tries it again.
  async function load(...names) {
    const parts = await Promise.all(names.map((n) => {
      if (!tools[n]) throw new Error('Engine.load: no tool called ' + n);
      return got[n] || (got[n] = tools[n]().catch((e) => { delete got[n]; throw e; }));
    }));
    return Object.assign({}, ...parts);
  }

  // A Jolt world with two layers: STILL things (ground, walls) and MOVING ones. Still things never test each other.
  // step(dt) runs fixed 1/60 s steps and returns how far it is into the next one (0 to 1), for smoothing the drawing.
  function physicsWorld(Jolt, { gravity = -9.81, maxBodies = 4096 } = {}) {
    const STILL = 0, MOVING = 1, H = 1 / 60;
    const pairs = new Jolt.ObjectLayerPairFilterTable(2);
    pairs.EnableCollision(STILL, MOVING);
    pairs.EnableCollision(MOVING, MOVING);
    const layers = new Jolt.BroadPhaseLayerInterfaceTable(2, 2);
    for (const l of [STILL, MOVING]) { const b = new Jolt.BroadPhaseLayer(l); layers.MapObjectToBroadPhaseLayer(l, b); Jolt.destroy(b); }
    const set = new Jolt.JoltSettings();
    set.mMaxBodies = maxBodies;
    set.mMaxBodyPairs = set.mMaxContactConstraints = maxBodies * 4;
    set.mObjectLayerPairFilter = pairs;
    set.mBroadPhaseLayerInterface = layers;
    set.mObjectVsBroadPhaseLayerFilter = new Jolt.ObjectVsBroadPhaseLayerFilterTable(layers, 2, pairs, 2);
    const jolt = new Jolt.JoltInterface(set);
    Jolt.destroy(set);
    const system = jolt.GetPhysicsSystem(), bodies = system.GetBodyInterface();
    const g = new Jolt.Vec3(0, gravity, 0);
    system.SetGravity(g);
    Jolt.destroy(g);
    let left = 0;

    // shape: a Jolt shape. Returns the body, already in the world. change(settings) can set friction, mass and so on.
    function add(shape, { x = 0, y = 0, z = 0, quaternion = null, still = false, change = null } = {}) {
      const p = new Jolt.RVec3(x, y, z), q = quaternion ? new Jolt.Quat(quaternion.x, quaternion.y, quaternion.z, quaternion.w) : new Jolt.Quat(0, 0, 0, 1);
      const s = new Jolt.BodyCreationSettings(shape, p, q, still ? Jolt.EMotionType_Static : Jolt.EMotionType_Dynamic, still ? STILL : MOVING);
      if (change) change(s);
      const body = bodies.CreateBody(s);
      Jolt.destroy(s); Jolt.destroy(p); Jolt.destroy(q);
      bodies.AddBody(body.GetID(), still ? Jolt.EActivation_DontActivate : Jolt.EActivation_Activate);
      return body;
    }

    // The exact triangles of a three.js mesh as a still body: ground, buildings, ramps. Never for things that move.
    function addStillMesh(mesh) {
      mesh.updateWorldMatrix(true, false);
      const pos = mesh.geometry.attributes.position, idx = mesh.geometry.index, n = (idx ? idx.count : pos.count) / 3;
      const list = new Jolt.TriangleList(), v = new THREE.Vector3();
      list.resize(n);
      for (let t = 0; t < n; t++) {
        const tri = list.at(t);
        for (let k = 0; k < 3; k++) {
          v.fromBufferAttribute(pos, idx ? idx.getX(t * 3 + k) : t * 3 + k).applyMatrix4(mesh.matrixWorld);
          const o = tri.get_mV(k);
          o.x = v.x; o.y = v.y; o.z = v.z;
        }
      }
      const mats = new Jolt.PhysicsMaterialList(), ss = new Jolt.MeshShapeSettings(list, mats), made = ss.Create();
      if (made.HasError()) throw new Error('addStillMesh: ' + made.GetError().c_str());
      const body = add(made.Get(), { still: true });
      Jolt.destroy(ss); Jolt.destroy(list); Jolt.destroy(mats);
      return body;
    }

    return {
      system, bodies, STILL, MOVING, add, addStillMesh,
      step(dt) {
        left = Math.min(left + dt, 0.1);   // after a long pause, don't try to catch up
        while (left >= H) { jolt.Step(H, 1); left -= H; }
        return left / H;
      },
      // copy a body's place onto a three.js object
      place(body, object) {
        const p = body.GetPosition(), q = body.GetRotation();
        object.position.set(p.GetX(), p.GetY(), p.GetZ());
        object.quaternion.set(q.GetX(), q.GetY(), q.GetZ(), q.GetW());
      },
      remove(body) { const id = body.GetID(); bodies.RemoveBody(id); bodies.DestroyBody(id); },
      destroy() { Jolt.destroy(jolt); },
    };
  }

  // Paths over a big map, made one square at a time as it is needed. The map is a grid of squares `tile` metres wide,
  // starting at `origin`; build(i, j) makes (or makes again) one of them from what your game says is there:
  //   ground(x0, z0, x1, z1)   [positions, indices, land]: flat arrays of triangles you can walk on, facing up. land: how many
  //                            of them, from the first, are open ground; the rest are floors (porches, bridges). Default: all
  //   solids(x0, z0, x1, z1)   what is in the way: [{ x, z, r, y0, y1 }] round, or [{ x, z, hx, hz, c, s, y0, y1 }] boxes turned
  //                            by an angle whose cosine and sine are c and s
  // path(from, to) gives the corners to walk through, or null where there is no square yet. A path that can't get all the
  // way stops as near as it can; path(from, to, true) keeps off the floors (horses, cars). cell: detail in metres; radius, height, climb: the walker's, in metres; slope: degrees. squares: the most kept at once
  // (build fails past that: drop old ones).
  function pathWorld(R, { origin, tile = 48, cell = 0.3, radius = 0.4, height = 1.8, climb = 0.5, slope = 42, squares = 256, ground, solids }) {
    const ch = 0.1, n = Math.round(tile / cell), W = n * cell, up = Math.ceil(height / ch), step = Math.floor(climb / ch), rad = Math.ceil(radius / cell), edge = rad + 3, pad = edge * cell;
    const nav = new R.NavMesh(), par = R.NavMeshParams.create({ orig: origin, tileWidth: W, tileHeight: W, maxTiles: squares, maxPolys: 1 << 12 });
    if (!nav.initTiled(par)) throw new Error('pathWorld: could not start');
    const query = new R.NavMeshQuery(nav, { maxNodes: 2048 }), have = new Map();
    const at = (x, z) => [Math.floor((x - origin.x) / W), Math.floor((z - origin.z) / W)], key = (i, j) => i + ',' + j;

    function build(i, j) {
      const x0 = origin.x + i * W - pad, z0 = origin.z + j * W - pad, x1 = x0 + W + pad * 2, z1 = z0 + W + pad * 2, [xyz, tris, land = tris.length / 3] = ground(x0, z0, x1, z1), count = tris.length / 3;
      drop(i, j);
      have.set(key(i, j), true);   // (an empty square counts as made)
      if (!count) return true;
      let lo = Infinity, hi = -Infinity;
      for (let k = 1; k < xyz.length; k += 3) { if (xyz[k] < lo) lo = xyz[k]; if (xyz[k] > hi) hi = xyz[k]; }
      const min = [x0, lo - 1, z0], max = [x1, hi + height + 1, z1], ctx = new R.RecastBuildContext(), free = [() => ctx.destroy()];
      const own = (o, f) => { free.push(() => f(o)); return o; }, list = (C) => own(new C(), (a) => a.destroy());
      try {
        const V = list(R.VerticesArray), F = list(R.TrianglesArray), A = list(R.TriangleAreasArray), size = n + edge * 2;
        V.copy(xyz); F.copy(tris); A.resize(count);
        const hf = own(R.allocHeightfield(), R.freeHeightfield);
        if (!R.createHeightfield(ctx, hf, size, size, min, max, cell, ch)) return false;
        R.markWalkableTriangles(ctx, slope, V, xyz.length / 3, F, count, A);
        for (let k = 0; k < land; k++) if (A.get(k)) A.set(k, 1);   // (where a floor lies on the land, the higher number wins)
        R.rasterizeTriangles(ctx, V, xyz.length / 3, F, A, count, hf, step);
        R.filterLowHangingWalkableObstacles(ctx, step, hf);
        R.filterLedgeSpans(ctx, up, step, hf);
        R.filterWalkableLowHeightSpans(ctx, up, hf);
        const c = own(R.allocCompactHeightfield(), R.freeCompactHeightfield);
        if (!R.buildCompactHeightfield(ctx, up, step, hf, c)) return false;
        const P = list(R.VerticesArray);
        for (const s of solids(x0, z0, x1, z1)) {
          const low = s.y0 - height, top = s.y1 - climb;      // someone whose feet are between these would walk into it
          if (top <= low) continue;
          if (s.r != null) { R.markCylinderArea(ctx, [s.x, low, s.z], s.r, top - low, 0, c); continue; }
          const q = [];
          for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) q.push(s.x + u * s.hx * s.c - v * s.hz * s.s, 0, s.z + u * s.hx * s.s + v * s.hz * s.c);
          P.copy(q);
          R.markConvexPolyArea(ctx, P, 4, low, top, 0, c);
        }
        R.erodeWalkableArea(ctx, rad, c);                      // (after the solids, so walkers keep clear of them too)
        R.buildDistanceField(ctx, c);
        if (!R.buildRegions(ctx, c, edge, 64, 400)) return false;
        const lines = own(R.allocContourSet(), R.freeContourSet), polys = own(R.allocPolyMesh(), R.freePolyMesh), fine = own(R.allocPolyMeshDetail(), R.freePolyMeshDetail);
        if (!R.buildContours(ctx, c, 1.3, Math.round(12 / cell), lines, R.Recast.RC_CONTOUR_TESS_WALL_EDGES) || !R.buildPolyMesh(ctx, lines, 6, polys)) return false;
        if (!polys.npolys()) return true;
        if (!R.buildPolyMeshDetail(ctx, polys, c, 4, 0.5, fine)) return false;
        for (let k = 0; k < polys.npolys(); k++) { polys.setFlags(k, polys.areas(k) === 1 ? 1 : 2); polys.setAreas(k, 0); }
        const m = own(new R.NavMeshCreateParams(), (o) => o.destroy());
        m.setPolyMeshCreateParams(polys); m.setPolyMeshDetailCreateParams(fine);
        m.setWalkableHeight(height); m.setWalkableRadius(radius); m.setWalkableClimb(climb);
        m.setCellSize(cell); m.setCellHeight(ch); m.setBuildBvTree(true); m.setTileX(i); m.setTileY(j);
        const made = R.createNavMeshData(m);
        if (!made.success) return false;
        const put = nav.addTile(made.navMeshData, R.Detour.DT_TILE_FREE_DATA, 0);
        if (R.statusFailed(put.status)) { made.navMeshData.destroy(); return false; }
        return true;
      } finally { for (const f of free.reverse()) f(); }
    }
    function drop(i, j) { if (have.delete(key(i, j))) { const ref = nav.getTileRefAt(i, j, 0); if (ref) nav.removeTile(ref); } }

    const near = { x: 1.5, y: 3, z: 1.5 }, far = { x: 4, y: 5, z: 4 }, all = new R.QueryFilter(), open = new R.QueryFilter();
    all.includeFlags = 3; open.includeFlags = 1;
    function path(from, to, offFloors) {
      const filter = offFloors ? open : all;
      if (!have.has(key(...at(from.x, from.z))) || !have.has(key(...at(to.x, to.z)))) return null;
      const a = query.findNearestPoly(from, { halfExtents: near, filter }), b = query.findNearestPoly(to, { halfExtents: far, filter });
      if (!a.success || !b.success || !a.nearestRef || !b.nearestRef) return null;
      const way = query.findPath(a.nearestRef, b.nearestRef, a.nearestPoint, b.nearestPoint, { filter, maxPathPolys: 256 });
      try {
        if (!way.success || !way.polys.size) return null;
        let end = b.nearestPoint;
        const last = way.polys.get(way.polys.size - 1);
        if (last !== b.nearestRef) { const q = query.closestPointOnPoly(last, end); if (!q.success) return null; end = q.closestPoint; }
        const line = query.findStraightPath(a.nearestPoint, end, way.polys, { maxStraightPathPoints: 128 }), out = [];
        for (let k = 0; k < line.straightPathCount; k++) out.push({ x: line.straightPath.get(k * 3), y: line.straightPath.get(k * 3 + 1), z: line.straightPath.get(k * 3 + 2) });
        line.straightPath.destroy(); line.straightPathFlags.destroy(); line.straightPathRefs.destroy();
        return out.length ? out : null;
      } finally { way.polys.destroy(); }
    }
    return { nav, query, at, build, drop, path, has: (i, j) => have.has(key(i, j)), get count() { return have.size; } };
  }

  // A lighter copy of a geometry: keep = share of triangles to aim for, error = how far the shape may move, as a share
  // of its size. Every attribute is kept, and normals and colours count, so shading holds up. For THREE.LOD.
  function lighter(Meshopt, geometry, keep = 0.25, error = 0.02) {
    const S = Meshopt.MeshoptSimplifier, pos = geometry.attributes.position, n = pos.count;
    const idx = geometry.index ? new Uint32Array(geometry.index.array) : Uint32Array.from({ length: n }, (_, i) => i);
    const xyz = new Float32Array(n * 3), extra = [];
    for (let i = 0; i < n; i++) { xyz[i * 3] = pos.getX(i); xyz[i * 3 + 1] = pos.getY(i); xyz[i * 3 + 2] = pos.getZ(i); }
    for (const [name, weight] of [['normal', 0.5], ['color', 1]]) if (geometry.attributes[name]) extra.push([geometry.attributes[name], weight]);
    const w = extra.length * 3, at = new Float32Array(n * w), weights = extra.flatMap(([, k]) => [k, k, k]);
    extra.forEach(([a], e) => { for (let i = 0; i < n; i++) { at[i * w + e * 3] = a.getX(i); at[i * w + e * 3 + 1] = a.getY(i); at[i * w + e * 3 + 2] = a.getZ(i); } });
    const want = Math.max(3, Math.floor(idx.length * keep / 3) * 3);
    const [out] = w ? S.simplifyWithAttributes(idx, xyz, 3, at, w, weights, null, want, error) : S.simplify(idx, xyz, 3, want, error);
    const [map, used] = S.compactMesh(out);
    const g = new THREE.BufferGeometry();
    for (const name in geometry.attributes) {
      const a = geometry.attributes[name], size = a.itemSize, src = a.isInterleavedBufferAttribute ? a.clone() : a;
      const to = new src.array.constructor(used * size);
      for (let i = 0; i < n; i++) if (map[i] < used) for (let k = 0; k < size; k++) to[map[i] * size + k] = src.array[i * size + k];
      g.setAttribute(name, new THREE.BufferAttribute(to, size, src.normalized));
    }
    g.setIndex(new THREE.BufferAttribute(used > 65535 ? out : new Uint16Array(out), 1));
    return g;
  }

  window.Engine = { load, physicsWorld, pathWorld, lighter };
})();
