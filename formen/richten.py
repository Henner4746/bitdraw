"""Zweite Ladung: dreht, säubert und verwirft fertige Formen aus neu/ und legt sie nach fertig2/.   python richten.py [bogen]"""
import json, pathlib, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont
H = pathlib.Path(__file__).parent; T = np.dtype([('p', '<u2', 3), ('n', 'u1', 2), ('c', 'u1', 3), ('s', 'u1')])
WEG = set('akkordeon blut bohrinsel dachs drucker eisbaer eisberg gebiss geier haemoglobin hantel kampfjet kokosnuss kolosseum koi koralle loewenzahn maehdrescher mais panzer ratte reifen ritterruestung wrightflyer hydraulik getriebe vogelnest'.split())
DREH = {'marienkaefer': [('x', -90), ('y', 90)], 'rotkehlchen': [('x', 90), ('y', -90)], 'weisserhai': [('x', 90), ('y', 90)], 'skorpion': [('x', -90), ('y', -90)], 'waschbaer': [('x', -90), ('y', -90)], 'zecke': [('x', 90), ('y', -90)], 'raupe': [('z', 90)], 'schild': [('x', -90)], 'gitarre': [('x', -90)], 'brezel': [('x', -90)], 'gluehbirne': [('z', 45)]}; SCHWARZ = {'krabbe', 'kuerbis'}; SAUBER = {'oktopus', 'bier'}
def lies(p):
    r = p.read_bytes(); n = len(r) // 12 if len(r) % 12 == 0 else len(r) // 13; O = np.frombuffer(r[:n * 12], T); o = O['n'] / 127.5 - 1; N = np.stack([o[:, 0], o[:, 1], 1 - abs(o[:, 0]) - abs(o[:, 1])], 1); m = N[:, 2] < 0; a = N[m].copy(); N[m, 0] = (1 - abs(a[:, 1])) * np.where(a[:, 0] < 0, -1, 1); N[m, 1] = (1 - abs(a[:, 0])) * np.where(a[:, 1] < 0, -1, 1); return O['p'] / 65535 * 2 - 1, N / (np.linalg.norm(N, axis=1, keepdims=True) + 1e-9), O['c'], O['s']
def schreib(p, P, N, C, S):
    u, o = P.min(0), P.max(0); P = (P - (u + o) / 2) / ((o - u).max() / 2); N = N / abs(N).sum(1, keepdims=True); m = N[:, 2] < 0; a = N[m].copy(); N[m, 0] = (1 - abs(a[:, 1])) * np.where(a[:, 0] < 0, -1, 1); N[m, 1] = (1 - abs(a[:, 0])) * np.where(a[:, 1] < 0, -1, 1)
    O = np.zeros(len(P), T); O['p'] = np.clip((P + 1) / 2 * 65535 + .5, 0, 65535); O['n'] = np.clip((N[:, :2] + 1) * 127.5 + .5, 0, 255); O['c'] = C; O['s'] = S; p.write_bytes(O.tobytes())
def rot(d):
    R = np.eye(3)
    for a, g in d: c, s = np.cos(np.radians(g)), np.sin(np.radians(g)); R = {'x': np.array([[1, 0, 0], [0, c, -s], [0, s, c]]), 'y': np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]]), 'z': np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])}[a] @ R
    return R
def bild(P, N, C, S, g=250, kipp=-.18, dreh=-.45):
    R = rot([('y', np.degrees(dreh)), ('x', np.degrees(kipp))]); P = P @ R.T; N = (N @ R.T).copy(); N[(S >> 7 > 0) & (N[:, 2] < 0)] *= -1; L = np.array([-.4, -.7, .6]); L /= np.linalg.norm(L); c = np.clip(C * (.45 + .6 * np.clip(N @ L, 0, 1))[:, None], 0, 255).astype('u1'); m = abs(P[:, :2]).max() * 1.05; X, Y = [((P[:, i] / m + 1) / 2 * (g - 1)).astype(int) for i in (0, 1)]; q = np.argsort(P[:, 2]); B = np.full((g + 4, g + 4, 3), 225, 'u1')
    for dx in range(4):
        for dy in range(4): B[Y[q] + dy, X[q] + dx] = c[q]
    return Image.fromarray(B)
def bogen(L, aus, sp=10):
    F = ImageFont.truetype('C:/Windows/Fonts/arialbd.ttf', 19); o = Image.new('RGB', (sp * 258, -(-len(L) // sp) * 282), 'white'); d = ImageDraw.Draw(o)
    for k, (t, A) in enumerate(L): x, y = k % sp * 258, k // sp * 282; o.paste(bild(*A), (x, y)); d.text((x + 4, y + 255), t, fill='black', font=F)
    o.save(aus)
def kipp(P): h = abs(P[:, 1]).max(); return -.7 if h < .2 else -.5 if h < .36 else -.3 if h < .55 else -.18
def alle():
    alt = {p.stem for p in (H / 'fertig').glob('*.bin')}; Z = H / 'fertig2'; Z.mkdir(exist_ok=True); L = []
    for p in sorted((H / 'neu').glob('*.bin')):
        i = p.stem
        if i in alt or i in WEG: continue
        P, N, C, S = lies(p); m = np.ones(len(P), bool)
        if i in DREH: R = rot(DREH[i]); P, N = P @ R.T, N @ R.T
        if i in SCHWARZ: m &= ~((C.max(1) < 12) & (P[:, 1] > np.percentile(P[:, 1], 70)))
        if i == 'bier': m &= P[:, 1] > -.72
        if i == 'brezel': m &= C[:, 0] > C[:, 2].astype(int) + 25
        from scipy.spatial import cKDTree
        if i in ('oktopus', 'bier', 'waschbaer', 'brezel', 'himbeere') or True:   # einsame Punkte weg
            d = cKDTree(P[m]).query(P[m], 9)[0][:, 8]; q = np.flatnonzero(m); m[q[d > np.median(d) * 5]] = False
        if i == 'moai': C = np.clip(C.astype(int) * 2.2 + 30, 0, 255).astype('u1')
        if i == 'oktopus': v = np.median(P[m], 0); m &= np.linalg.norm(P - v, axis=1) < np.percentile(np.linalg.norm(P - v, axis=1), 99.2)
        schreib(Z / p.name, P[m], N[m], C[m], S[m]); L.append(i)
    return L
if __name__ == '__main__':
    L = alle(); print(len(L)); A = []
    for i in list(DREH) + ['krabbe', 'kuerbis', 'oktopus', 'bier', 'moai', 'platine', 'pizza', 'schach', 'plattenspieler']: Q = lies(H / 'fertig2' / f'{i}.bin'); A.append((i, Q))
    bogen(A, sys.argv[1])
