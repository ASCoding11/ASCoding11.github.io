"""Which spot on the MakeHuman head each of the 478 face landmarks is: the average head is drawn with its skin, the landmark
finder looks at the picture, and what it finds is read back onto the mesh. Writes marks.npz (vertex numbers and weights).
    python -I marks.py                    (needs MH_DIR and FACE_TASK)"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from PIL import Image
import mh
TASK = os.environ.get('FACE_TASK', os.path.expanduser('~/faces/face_landmarker.task'))
_det = None
def detect(rgb):
    """(478,3) landmarks in pixels (z in the same scale, + away) or None"""
    global _det
    import mediapipe as mp; from mediapipe.tasks.python import vision, BaseOptions
    if _det is None: _det = vision.FaceLandmarker.create_from_options(vision.FaceLandmarkerOptions(base_options=BaseOptions(model_asset_path=TASK), num_faces=1, min_face_detection_confidence=0.2, output_facial_transformation_matrixes=True))
    r = _det.detect(mp.Image(image_format=mp.ImageFormat.SRGB, data=np.ascontiguousarray(rgb)))
    if not r.face_landmarks: return None
    H, W = rgb.shape[:2]; return np.array([[p.x * W, p.y * H, p.z * W] for p in r.face_landmarks[0]])

def draw(V, F, FT, UV, G, skin, eye, yaw=0, S=900, f=2.4, d=1.2):
    """a lit picture of the head (camera at d metres); returns the picture, triangle numbers and weights"""
    body = np.isin(G, ['body']); eyes = np.array([g in ('helper-l-eye', 'helper-r-eye') for g in G]); T = mh.tri(F[body | eyes]); TT = mh.tri(FT[body | eyes]); isE = np.tile(eyes[body | eyes], 2)
    c = V[F[eyes].reshape(-1)].mean(0) - [0, 0.02, 0.03]; a = np.radians(yaw); R = np.array([[np.cos(a), 0, np.sin(a)], [0, 1, 0], [-np.sin(a), 0, np.cos(a)]])
    X = (V - c) @ R.T; z = d - X[:, 2]; P = np.c_[S / 2 + X[:, 0] / z * f * S * d / 2 / 0.6, S / 2 - X[:, 1] / z * f * S * d / 2 / 0.6, z]
    keep = (z[T] > 0.2).all(1) & (V[T][:, :, 1].min(1) > c[1] - 0.3); T, TT, isE = T[keep], TT[keep], isE[keep]
    idb, bc, _ = mh.raster(P, T, S, S); m = idb >= 0; t = idb[m]; N = mh.normals(X, T); n = (N[T[t]] * bc[m][..., None]).sum(1); n /= np.linalg.norm(n, axis=1, keepdims=True)
    uv = (UV[TT[t]] * bc[m][..., None]).sum(1); H = skin.shape[0]; col = mh.bilinear(skin, uv[:, 0] * H, (1 - uv[:, 1]) * H)
    e = isE[t]
    if e.any(): h = eye.shape[0]; col[e] = mh.bilinear(eye, uv[e][:, 0] * h, (1 - uv[e][:, 1]) * h)
    im = np.full((S, S, 3), 200.0); im[m] = col * (0.55 + 0.45 * np.clip(n @ np.array([0.1, 0.35, 0.93]), 0, 1))[:, None]
    return np.clip(im, 0, 255).astype(np.uint8), idb, bc, T

if __name__ == '__main__':
    V, F, FT, UV, G = mh.base(); X = mh.MH + '/x/makehuman_system_assets_cc0/'; eye = np.asarray(Image.open(X + 'eyes/materials/brown_eye.png').convert('RGB')).astype(float)
    acc = None; W = np.zeros((478, 3)); hits = []
    for g, sk in ((0, 'skins/middleage_caucasian_female/middleage_lightskinned_female_diffuse.png'), (1, 'skins/middleage_caucasian_male/middleage_lightskinned_male_diffuse.png')):
        v = V + mh.macro(g, 35); skin = np.asarray(Image.open(X + sk).convert('RGB')).astype(float)
        im, idb, bc, T = draw(v, F, FT, UV, G, skin, eye); L = detect(im); Image.fromarray(im).save('/tmp/shots/mh%d.jpg' % g)
        print(g, None if L is None else L.shape)
        x, y = np.clip(L[:, 0].astype(int), 0, 899), np.clip(L[:, 1].astype(int), 0, 899)
        from scipy import ndimage
        near = ndimage.distance_transform_edt(idb < 0, return_distances=False, return_indices=True); yy, xx = near[0][y, x], near[1][y, x]
        # (a lid's mark that fell on the eyeball belongs to the lid's edge beside it; the last ten are the irises)
        nb = np.isin(np.arange(len(V)), F[G == 'body']); isB = (idb >= 0) & nb[T[idb]].all(2); near = ndimage.distance_transform_edt(~isB, return_distances=False, return_indices=True)
        yy[:468], xx[:468] = near[0][y[:468], x[:468]], near[1][y[:468], x[:468]]
        hits.append((T[idb[yy, xx]], bc[yy, xx], v))
        d = np.asarray(Image.fromarray(im)).copy()
        for a, b in zip(x, y): d[b - 1:b + 1, a - 1:a + 1] = (255, 0, 0)
        Image.fromarray(d).save('/tmp/shots/mhl%d.jpg' % g)
    a = (V[hits[0][0]] * hits[0][1][..., None]).sum(1); b = (V[hits[1][0]] * hits[1][1][..., None]).sum(1); print('difference between the two (mm): median %.1f, 95%% %.1f' % (np.median(np.linalg.norm(a - b, axis=1)) * 1000, np.percentile(np.linalg.norm(a - b, axis=1), 95) * 1000))
    np.savez(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'marks.npz'), v=np.stack([hits[0][0], hits[1][0]]), w=np.stack([hits[0][1], hits[1][1]]).astype('f4'))
