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

  window.Engine = { load, physicsWorld, lighter };
})();
