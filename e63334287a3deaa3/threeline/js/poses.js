/*
 * Authored poses (TL.Poses): how a person swings, falls, dives, clings and throws a line, which no motion capture has.
 * Each is written as directions in the character's own upright frame (+X their left, +Y up, +Z ahead); bake() turns them into ordinary library
 * poses, so they blend with the captured clips. The turn of the whole body in the air is not here (hero.js, actor.tilt).
 *   arm: { ua upper arm, fa forearm, fd fingers, pm palm faces, cl shoulder raised (deg) }   leg: { th thigh, sh shin, kn knee faces, ft toes }
 *   back: [pitch, yaw, roll] over the spine (deg; + forward, + left, + right shoulder down), head: the same over neck and head, p: the hips moved
 */
(function () {
  'use strict';
  var T = THREE, M = TL.M, D = Math.PI / 180, S = TL.Poses = { ready: false, P: {} };
  var arm = function (ua, fa, fd, pm, cl) { return { ua: ua, fa: fa, fd: fd || fa, pm: pm, cl: cl || 0 }; }, leg = function (th, sh, ft, kn) { return { th: th, sh: sh, ft: ft, kn: kn }; };
  // one side written down stands for both unless l and r differ (x is mirrored)
  var DEF = {
    // THE SWING, in the order a trapeze flyer goes through it. The hand on the line is put there by hero.js; the other arm is written here
    down: { back: [-12, 0, 0], head: [-10, 0, 0], arm: arm([.62, -.50, -.60], [.50, -.60, -.62], [.4, -.7, -.6], [.1, -.5, -.85], 4), l: leg([.06, -.90, -.42], [.02, -.62, -.78], [.02, -.80, -.6]), r: leg([-.07, -.97, -.18], [-.02, -.66, -.75], [-.02, -.80, -.6]) },
    low: { back: [6, 0, 0], head: [-6, 0, 0], arm: arm([.55, -.80, -.10], [.40, -.86, .28], [.3, -.8, .5], [.05, -.9, -.4], 2), l: leg([.07, -.98, .16], [.02, -.96, -.26], [.05, -.9, .4]), r: leg([-.07, -.93, .36], [-.02, -.90, -.44], [-.05, -.9, .4]) },
    up: { back: [16, 0, 0], head: [-14, 0, 0], arm: arm([.70, -.35, .55], [.55, -.10, .82], [.5, 0, .86], [0, -.95, -.2], 8), l: leg([.10, -.34, .93], [.03, -.42, .90], [.03, -.1, .99]), r: leg([-.12, -.55, .82], [-.03, -.72, .69], [-.03, -.3, .95]) },
    // heavy and square, both hands on the line: Marlow
    downM: { back: [-7, 0, 0], head: [-6, 0, 0], arm: arm([.3, .9, .2], [-.1, .95, .1], [0, 1, 0], [-.9, 0, .3], 22), l: leg([.16, -.95, -.22], [.06, -.80, -.60], [.05, -.9, -.4]), r: leg([-.16, -.98, -.05], [-.06, -.84, -.54], [-.05, -.9, -.4]) },
    upM: { back: [12, 0, 0], head: [-10, 0, 0], arm: arm([.3, .9, .2], [-.1, .95, .1], [0, 1, 0], [-.9, 0, .3], 22), l: leg([.18, -.50, .84], [.05, -.93, .36], [.1, -.4, .9]), r: leg([-.18, -.62, .76], [-.05, -.96, .26], [-.1, -.4, .9]) },
    // OFF THE LINE
    rise: { back: [-10, 0, 0], head: [-12, 0, 0], arm: arm([.80, .35, -.20], [.72, .62, .10], [.6, .7, .3], [.2, -.5, .8], 14), l: leg([.10, -.99, -.05], [.02, -.95, -.30], [.04, -.97, -.2]), r: leg([-.12, -.70, .70], [-.03, -.92, -.38], [-.04, -.95, .1]) },
    fall: { back: [8, 0, 0], head: [-14, 0, 0], arm: arm([.88, .12, .02], [.66, .60, .35], [.5, .7, .5], [.1, -.6, .8], 12), l: leg([.18, -.72, .66], [.05, -.90, -.42], [.05, -.8, .5]), r: leg([-.16, -.96, .12], [-.04, -.78, -.62], [-.04, -.9, .2]) },
    fall2: { back: [6, 14, 0], head: [-14, -10, 0], arm: arm([.86, -.12, -.30], [.80, .36, .15], [.6, .6, .4], [.1, -.6, .8], 10), l: leg([.14, -.97, .02], [.04, -.80, -.60], [.04, -.9, .2]), r: leg([-.18, -.66, .72], [-.05, -.93, -.32], [-.05, -.8, .5]) },
    dive: { back: [-6, 0, 0], head: [-26, 0, 0], arm: arm([.34, -.92, -.20], [.12, -.98, -.10], [.05, -.99, -.1], [-.95, 0, -.2], -2), l: leg([.04, -.998, -.03], [.01, -.99, -.10], [.01, -.99, -.1]), r: leg([-.04, -.99, .06], [-.01, -.985, -.15], [-.01, -.99, -.1]) },
    tuck: { back: [44, 0, 0], head: [22, 0, 0], arm: arm([.34, -.70, .62], [-.10, -.86, .50], [-.3, -.8, .5], [-.8, -.2, -.5], 2), l: leg([.14, .22, .96], [.03, -.90, -.42], [.03, -.8, .5]), r: leg([-.14, .16, .97], [-.03, -.92, -.38], [-.03, -.8, .5]) },
    layout: { back: [-18, 0, 0], head: [-16, 0, 0], arm: arm([.97, .05, -.20], [.98, .15, -.05], [.98, .15, 0], [0, -.98, .1], 6), l: leg([.05, -.98, -.16], [.01, -.95, -.30], [.01, -.98, -.2]), r: leg([-.05, -.98, -.16], [-.01, -.95, -.30], [-.01, -.98, -.2]) },
    twist: { back: [-4, 26, 0], head: [0, 18, 0], armL: arm([.10, -.30, .95], [-.80, .10, .58], [-.9, .1, .4], [0, -.3, -.9], 4), armR: arm([-.30, -.30, -.90], [.45, -.10, -.88], [.7, 0, -.7], [0, -.3, .9], 4), l: leg([.04, -.99, .08], [.01, -.98, -.18], [.01, -.98, -.1]), r: leg([-.02, -.99, .12], [.08, -.98, -.16], [.05, -.98, -.1]) },
    zip: { back: [-8, 0, 0], head: [-24, 0, 0], arm: arm([.30, .93, .20], [.02, .99, .10], [0, 1, 0], [-.9, 0, .3], 24), l: leg([.06, -.98, -.18], [.02, -.88, -.46], [.02, -.95, -.3]), r: leg([-.08, -.88, .46], [-.02, -.80, -.60], [-.02, -.95, -.2]) },
    // ON THINGS
    crawlA: { back: [2, 8, 6], head: [-22, 0, 0], armL: arm([.52, .74, .42], [.12, .84, .53], [0, .97, .22], [0, -.22, .97], 18), armR: arm([-.92, -.10, .38], [-.38, .62, .68], [-.1, .97, .22], [0, -.22, .97], 6), l: leg([.55, -.78, .30], [.10, -.85, .10], [.45, -.60, .66]), r: leg([-.84, .10, .54], [-.10, -.98, -.02], [-.55, -.4, .74]) },
    crawlB: { back: [2, -8, -6], head: [-22, 0, 0], armR: arm([-.52, .74, .42], [-.12, .84, .53], [0, .97, .22], [0, -.22, .97], 18), armL: arm([.92, -.10, .38], [.38, .62, .68], [.1, .97, .22], [0, -.22, .97], 6), r: leg([-.55, -.78, .30], [-.10, -.85, .10], [-.45, -.60, .66]), l: leg([.84, .10, .54], [.10, -.98, -.02], [.55, -.4, .74]) },
    perch: { back: [30, 0, 0], head: [-24, 0, 0], p: [0, -.44, -.04], armL: arm([.34, -.70, .62], [.10, -.62, .78], [0, -.8, .6], [-.5, -.8, 0], 0), armR: arm([-.30, -.94, .16], [-.05, -.99, .12], [0, -.8, .6], [0, -.6, -.8], -6), l: leg([.42, -.10, .90], [.05, -.93, -.36], [.24, -.05, .97]), r: leg([-.36, -.30, .88], [-.04, -.88, -.47], [-.2, -.05, .97]) },
    crouch: { back: [40, 0, 0], head: [-30, 0, 0], p: [0, -.36, -.06], arm: arm([.60, -.66, .45], [.30, -.88, .36], [.2, -.9, .4], [-.3, -.4, -.8], 4), l: leg([.34, -.30, .89], [.05, -.90, -.43], [.22, -.05, .97]), r: leg([-.34, -.52, .78], [-.05, -.80, -.60], [-.2, -.05, .97]) },
    kite: { back: [-6, 0, 0], head: [-12, 0, 0], arm: arm([.44, .86, .24], [.06, .98, .18], [0, 1, 0], [0, 0, 1], 26), l: leg([.08, -.97, -.22], [.02, -.80, -.60], [.02, -.9, -.4]), r: leg([-.08, -.86, .50], [-.02, -.88, -.47], [-.02, -.95, 0]) },
    // BLOWS AND LINES
    swingKick: { back: [-16, 0, 0], head: [8, 0, 0], arm: arm([.72, .45, -.45], [.55, .66, -.50], [.4, .8, -.4], [0, -.4, .9], 10), l: leg([.07, -.08, .99], [.01, -.02, 1], [0, .45, .89]), r: leg([-.08, -.06, .99], [-.01, 0, 1], [0, .45, .89]) },
    pull: { back: [-14, -16, 0], head: [10, 12, 0], armL: arm([.42, -.62, .20], [-.10, .20, .97], [-.2, .4, .9], [-.8, 0, -.3], 0), armR: arm([-.62, -.52, -.58], [-.16, .28, .94], [.1, .4, .9], [.9, 0, .1], 2), l: leg([.20, -.76, .62], [.06, -.97, -.22], [.16, -.05, .98]), r: leg([-.24, -.94, -.24], [-.08, -.84, -.54], [-.3, -.1, .94]), p: [0, -.12, -.10] },
    cast: { back: [10, 24, 0], head: [-8, -18, 0], armR: arm([-.24, .12, .96], [-.04, .16, .98], [0, .2, .98], [0, -.98, .1], 10), armL: arm([.66, -.50, -.55], [.40, -.30, .86], [.2, -.2, .95], [-.8, -.2, .3], 2), l: leg([.20, -.90, .38], [.06, -.95, -.30], [.16, -.05, .98]), r: leg([-.20, -.96, -.16], [-.07, -.88, -.46], [-.3, -.1, .94]) },
    hold: { back: [18, 0, 0], head: [-14, 0, 0], p: [0, -.20, 0], arm: arm([.62, -.10, .70], [.46, .34, .82], [.3, .8, .5], [.2, -.5, .84], 12), l: leg([.36, -.72, .58], [.10, -.95, -.28], [.3, -.05, .95]), r: leg([-.36, -.84, .20], [-.10, -.86, -.50], [-.4, -.05, .9]) },
    slam: { back: [50, 0, 0], head: [-34, 0, 0], p: [0, -.40, .04], arm: arm([.30, -.62, .72], [.10, -.94, .32], [.05, -.98, .2], [-.4, -.1, -.9], 2), l: leg([.36, -.34, .87], [.06, -.96, -.26], [.24, 0, .97]), r: leg([-.24, -.90, .30], [-.05, -.30, -.95], [-.04, -.88, .3]) },
    slamUp: { back: [-20, 0, 0], head: [-6, 0, 0], arm: arm([.26, .90, .30], [-.32, .82, -.42], [-.3, .8, -.5], [-.9, 0, .1], 26), l: leg([.14, -.62, .76], [.04, -.80, -.60], [.05, -.9, .2]), r: leg([-.14, -.74, .66], [-.04, -.82, -.57], [-.05, -.9, .2]) },
    // carried, wrapped, or being kept: for the people in the story
    bound: { back: [6, 0, 0], head: [8, 0, 0], arm: arm([.12, -.98, .08], [-.20, -.92, .30], [-.3, -.9, .3], [-.9, 0, -.3], 0), l: leg([.05, -.99, .08], [0, -.99, -.1], [.05, 0, .99]), r: leg([-.05, -.99, .06], [0, -.99, -.1], [-.05, 0, .99]) },
    sat: { back: [10, 0, 0], head: [6, 0, 0], p: [0, -.42, 0], arm: arm([.24, -.82, .50], [-.10, -.50, .86], [-.2, -.6, .8], [0, -.9, .1], 0), l: leg([.14, -.06, .99], [.02, -.99, .06], [.1, -.05, .99]), r: leg([-.14, -.06, .99], [-.02, -.99, .02], [-.1, -.05, .99]) }
  };
  var FING = /^(thumb|index|middle|ring|pinky)_/, V = function (a) { return new T.Vector3(a[0], a[1], a[2]).normalize(); };

  S.bake = function (tpl) {
    var A = TL.Anim, C = TL.Chars, root = T.SkeletonUtils.clone(tpl), b = {}; root.traverse(function (o) { if (o.isBone) b[o.name] = o; }); root.position.set(0, 0, 0); root.updateMatrixWorld(true);
    var sc = tpl.userData.sc || 1, names = A.bones, rest = {}, wq = {}, wp = {}, idle = A.sample(A.clips.idle, 0, A.pose());
    names.forEach(function (n) { if (!b[n]) return; rest[n] = b[n].quaternion.clone(); wq[n] = b[n].getWorldQuaternion(new T.Quaternion()); wp[n] = b[n].getWorldPosition(new T.Vector3()); }); var pel0 = b.pelvis.position.clone();
    var hand = { l: C.palmOf(tpl.userData.kind || tpl.userData._name, 'l'), r: C.palmOf(tpl.userData.kind || tpl.userData._name, 'r') };
    var m1 = new T.Matrix4(), m2 = new T.Matrix4(), x = new T.Vector3(), y = new T.Vector3(), q1 = new T.Quaternion(), q2 = new T.Quaternion();
    function basis(out, a, h) { x.crossVectors(h, a); if (x.lengthSq() < 1e-8) x.set(0, 0, 1); x.normalize(); y.crossVectors(x, a); return out.makeBasis(a, y.normalize(), x); }
    // turn a bone from its rest (pointing a0, hinge h0) so that it points a1 with its hinge along h1
    function orient(n, a0, h0, a1, h1) { q1.setFromRotationMatrix(basis(m1, a1, h1)); q2.setFromRotationMatrix(basis(m2, a0, h0)); C.setWorldQ(b[n], q1.multiply(q2.invert()).multiply(wq[n])); }
    function dir(p, q) { return new T.Vector3().subVectors(wp[q], wp[p]).normalize(); }
    function hinge(a, c, fall) { var h = new T.Vector3().crossVectors(a, c); return h.length() < 0.12 ? fall.clone().addScaledVector(a, -fall.dot(a)).normalize() : h.normalize(); }
    var AX = new T.Vector3(1, 0, 0), UPV = new T.Vector3(0, 1, 0), AZ = new T.Vector3(0, 0, 1);
    function chain(list, pyr) { list.forEach(function (e) { var k = e[1] * D; if (pyr[1]) C.rotWorld(b[e[0]], q1.setFromAxisAngle(UPV, pyr[1] * k)); if (pyr[2]) C.rotWorld(b[e[0]], q1.setFromAxisAngle(AZ, -pyr[2] * k)); if (pyr[0]) C.rotWorld(b[e[0]], q1.setFromAxisAngle(AX, pyr[0] * k)); }); }
    function mir(o) { var r = {}; for (var k in o) r[k] = Array.isArray(o[k]) ? [-o[k][0], o[k][1], o[k][2]] : o[k]; return r; }
    Object.keys(DEF).forEach(function (name) {
      var d = DEF[name]; names.forEach(function (n) { if (b[n]) { if (FING.test(n)) { var i = A.idx[n] * 4; b[n].quaternion.set(idle.q[i], idle.q[i + 1], idle.q[i + 2], idle.q[i + 3]); } else b[n].quaternion.copy(rest[n]); } });
      b.pelvis.position.copy(pel0); if (d.p) { b.pelvis.position.x += d.p[0]; b.pelvis.position.z += d.p[1]; b.pelvis.position.y -= d.p[2]; } root.updateMatrixWorld(true);      // (the armature is Z up)
      if (d.back) chain([['spine_01', .28], ['spine_02', .34], ['spine_03', .38]], d.back); if (d.head) chain([['neck_01', .42], ['Head', .58]], d.head);
      ['l', 'r'].forEach(function (s) {
        var a = s === 'l' ? d.armL || d.arm : d.armR || (d.arm && mir(d.arm)), g = d[s], sx = s === 'l' ? 1 : -1;
        if (a) {
          if (a.cl) C.rotWorld(b['clavicle_' + s], q1.setFromAxisAngle(AZ, a.cl * D * sx));
          var u0 = dir('upperarm_' + s, 'lowerarm_' + s), f0 = dir('lowerarm_' + s, 'hand_' + s), h0 = hinge(u0, f0, AX), u1 = V(a.ua), f1 = V(a.fa), h1 = hinge(u1, f1, new T.Vector3().crossVectors(u1, AZ));
          orient('upperarm_' + s, u0, h0, u1, h1); orient('lowerarm_' + s, f0, h0, f1, h1);
          var H = hand[s], fd = V(a.fd), pm = a.pm ? V(a.pm) : new T.Vector3(0, -1, 0); basis(m1, fd, pm); q1.setFromRotationMatrix(m1); basis(m2, H.fd, H.palm); q2.setFromRotationMatrix(m2); C.setHandWorld(b['lowerarm_' + s], b['hand_' + s], q1.multiply(q2.invert()).clone(), 1, 0.5);
        }
        if (g) {
          var t0 = dir('thigh_' + s, 'calf_' + s), c0 = dir('calf_' + s, 'foot_' + s), th = V(g.th), sh = V(g.sh), kf = g.kn ? V(g.kn) : AZ, fall = new T.Vector3().crossVectors(th, kf).negate(); var k1 = hinge(th, sh, fall); if (k1.x < 0) k1.negate();
          orient('thigh_' + s, t0, AX, th, k1); orient('calf_' + s, c0, AX, sh, k1); if (g.ft) { var o0 = dir('foot_' + s, 'ball_' + s), o1 = V(g.ft); orient('foot_' + s, o0, AX, o1, k1); }
        }
      });
      var P = S.P[name] = A.pose(); names.forEach(function (n, i) { if (!b[n]) return; var q = b[n].quaternion; P.q[i * 4] = q.x; P.q[i * 4 + 1] = q.y; P.q[i * 4 + 2] = q.z; P.q[i * 4 + 3] = q.w; }); P.p[0] = b.pelvis.position.x / sc; P.p[1] = b.pelvis.position.y / sc; P.p[2] = b.pelvis.position.z / sc; P.w = 1;
    });
    S.ready = true;
  };
})();
