"""Planeten aus den freien Karten von Solar System Scope (CC BY 4.0, nach NASA-Daten): python -I planeten.py"""
import pathlib, sys, io, requests, numpy as np
from PIL import Image
B = pathlib.Path.home() / 'pixel-formen'; sys.path.insert(0, str(B / 'werk')); import wolke as w
K = dict(erde=('2k_earth_daymap.jpg', 23), mond=('2k_moon.jpg', 2), mars=('2k_mars.jpg', 25), jupiter=('2k_jupiter.jpg', 3), saturn=('2k_saturn.jpg', 26), uranus=('2k_uranus.jpg', 82), neptun=('2k_neptune.jpg', 28), venus=('2k_venus_atmosphere.jpg', 3), merkur=('2k_mercury.jpg', 0), sonne=('2k_sun.jpg', 7))
def bild(n):
    p = B / 'roh' / n
    if not p.exists(): r = requests.get('https://www.solarsystemscope.com/textures/download/' + n, timeout=90); r.raise_for_status(); Image.open(io.BytesIO(r.content)); p.write_bytes(r.content)
    return Image.open(p)
for i, (n, neig) in K.items():
    T = np.asarray(bild(n).convert('RGB'), float) / 255; N = 30000; k = np.arange(N); o = np.random.default_rng(3).permutation(N)
    # verschachtelt: erst grob, dann fein, damit auch der Dateianfang schon eine runde Kugel ergibt
    y = 1 - 2 * ((k * .7548776662 + .5) % 1); l = 2 * np.pi * ((k * .5698402910) % 1); r = np.sqrt(1 - y * y); P = np.stack([np.sin(l) * r, y, np.cos(l) * r], 1); h, b = T.shape[:2]; F = T[np.clip(((1 - y) / 2 * 0 + np.arccos(y) / np.pi) * h, 0, h - 1).astype(int), ((l / (2 * np.pi) + .5) % 1 * b).astype(int)]
    if i == 'erde':
        W = np.asarray(bild('2k_earth_clouds.jpg').convert('L'), float) / 255; a = np.clip(W[np.clip(np.arccos(y) / np.pi * W.shape[0], 0, W.shape[0] - 1).astype(int), ((l / (2 * np.pi) + .5) % 1 * W.shape[1]).astype(int)] * 1.25 - .12, 0, .92)[:, None]; F = np.clip(F ** .78 * 1.12, 0, 1) * (1 - a) + a
    if i in ('mond', 'merkur'): F = np.clip(F ** .85 * 1.12, 0, 1)
    NN = P.copy(); D = np.zeros(N, bool); ma = 1.
    if i == 'saturn':
        R = np.asarray(bild('2k_saturn_ring_alpha.png').convert('RGBA'), float) / 255; m = 16000; g = np.arange(m); q = np.sqrt(1.24 ** 2 + (2.27 ** 2 - 1.24 ** 2) * ((g * .7548776662) % 1)); t = 2 * np.pi * ((g * .5698402910) % 1); c = R[R.shape[0] // 2, np.clip((q - 1.24) / (2.27 - 1.24) * R.shape[1], 0, R.shape[1] - 1).astype(int)]; ok = np.random.default_rng(5).random(m) < c[:, 3] * 1.15
        P2 = np.stack([np.sin(t) * q, 0 * t, np.cos(t) * q], 1)[ok]; s = np.argsort(np.concatenate([np.arange(N) / N, np.arange(len(P2)) / len(P2)])); P = np.concatenate([P, P2])[s]; NN = np.concatenate([NN, np.tile([0, 1., 0], (len(P2), 1))])[s]; F = np.concatenate([F, c[ok, :3]])[s]; D = np.concatenate([D, np.ones(len(P2), bool)])[s]; ma = 2.27
    R3 = w.drehung([0, 0, 0, -neig]); P, NN = P @ R3.T / ma, NN @ R3.T; Q = P * [1, -1, 1]; NN = NN * [1, -1, 1]; S = w.striche(Q, NN); O = np.empty(len(Q), dtype=[('p', '<u2', 3), ('n', 'u1', 2), ('c', 'u1', 3), ('s', 'u1')]); O['p'] = np.round((np.clip(Q, -1, 1) * .5 + .5) * 65535); O['n'] = w.okta(NN); O['c'] = np.round(np.clip(F, 0, 1) * 255); O['s'] = np.minimum(127, np.round(S * 127)).astype(int) + 128 * D; O.tofile(B / 'fertig' / f'{i}.bin'); print(i, len(Q))
