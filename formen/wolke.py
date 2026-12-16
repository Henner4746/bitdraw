"""Macht aus einem 3D-Modell (GLB/OBJ) eine Punktwolke für die App.  Läuft auf dem Bauserver: python -I wolke.py id …
   Ergebnis je Punkt 12 Bytes: Ort 3×uint16, Normale 2×uint8 (Oktaeder), Farbe 3×uint8, Strichrichtung 7 Bit, dazu 1 Bit für dünne Flächen, die man von beiden Seiten sieht.
   Die Reihenfolge ist fein nach grob verschachtelt: Jeder Anfang der Datei ist schon eine gleichmäßige Wolke."""
import sys, re, json, pathlib, numpy as np, trimesh
from scipy.spatial import cKDTree
B = pathlib.Path.home() / 'pixel-formen'; rng = np.random.default_rng(7)

def farben(m, f, bc):
    v = m.visual; n = len(f)
    if isinstance(v, trimesh.visual.TextureVisuals):
        mat = v.material; bild = getattr(mat, 'baseColorTexture', None) if hasattr(mat, 'baseColorTexture') else getattr(mat, 'image', None); fak = getattr(mat, 'baseColorFactor', None)
        c = np.ones((n, 4))
        if bild is not None and v.uv is not None and len(v.uv) == len(m.vertices):
            T = np.asarray(bild.convert('RGBA'), dtype=np.float32) / 255; uv = (v.uv[m.faces[f]] * bc[..., None]).sum(1); h, w = T.shape[:2]
            c = T[np.clip(((1 - uv[:, 1]) % 1 * h).astype(int), 0, h - 1), np.clip((uv[:, 0] % 1 * w).astype(int), 0, w - 1)].astype(float)
        if fak is not None:
            fak = np.asarray(fak, dtype=float); fak = fak / 255 if fak.max() > 1 else fak; c[:, :3] *= np.clip(fak[:3], 0, 1) ** (1 / 2.2); c[:, 3] *= fak[3] if len(fak) > 3 else 1
        if str(getattr(mat, 'alphaMode', '') or '') != 'BLEND' and str(getattr(mat, 'alphaMode', '') or '') != 'MASK': c[:, 3] = 1
        return c
    try: k = np.asarray(v.vertex_colors, dtype=float) / 255; return (k[m.faces[f]] * bc[..., None]).sum(1)
    except Exception: return np.full((n, 4), .7)

def abtasten(teile, anz):
    A = np.array([m.area for m in teile]); P, N, C, K = [], [], [], []
    for i, m in enumerate(teile):
        n = int(np.ceil(anz * A[i] / A.sum()));
        if n < 1 or m.area <= 0: continue
        fl = m.area_faces; f = rng.choice(len(fl), n, p=fl / fl.sum()); r = rng.random((n, 2)); u = np.sqrt(r[:, 0]); bc = np.stack([1 - u, u * (1 - r[:, 1]), u * r[:, 1]], 1)
        P.append((m.triangles[f] * bc[..., None]).sum(1)); q = np.cross(m.triangles[f][:, 1] - m.triangles[f][:, 0], m.triangles[f][:, 2] - m.triangles[f][:, 0]); l = np.linalg.norm(q, axis=1, keepdims=True); N.append(q / np.maximum(l, 1e-20)); C.append(farben(m, f, bc)); K.append(np.full(n, i))
    return np.concatenate(P), np.concatenate(N), np.concatenate(C), np.concatenate(K)

def sehen(P, N, pix=340, richtungen=72):
    """Was sieht man von außen? Zählt je Punkt die Blickrichtungen und dreht die Normale zum Betrachter."""
    zahl = np.zeros(len(P)); vor = np.zeros(len(P)); rueck = np.zeros(len(P)); summe = np.zeros_like(P); g = (1 + 5 ** .5) / 2
    for i in range(richtungen):
        y = 1 - 2 * (i + .5) / richtungen; r = (1 - y * y) ** .5; w = 2 * np.pi * i / g; d = np.array([np.cos(w) * r, y, np.sin(w) * r]); u = np.cross(d, [0, 1, 0] if abs(y) < .9 else [1, 0, 0]); u /= np.linalg.norm(u); v = np.cross(d, u)
        a, b, t = P @ u, P @ v, P @ d; s = max(np.ptp(a), np.ptp(b)) / pix; ia = ((a - a.min()) / s).astype(int); ib = ((b - b.min()) / s).astype(int); k = ia * (pix + 2) + ib; tief = np.full((pix + 2) ** 2, -1e9); np.maximum.at(tief, k, t)
        T = tief.reshape(pix + 2, pix + 2); da = t > T.reshape(-1)[k] - s * 1.6 - s * 2.2 * np.sqrt(np.maximum(0, 1 - (N @ d) ** 2)); zahl += da; nd = N @ d; vor += da & (nd > .25); rueck += da & (nd < -.25); summe += da[:, None] * d
    vz = np.sign((summe * N).sum(1)); vz[vz == 0] = 1; return zahl, N * vz[:, None], (vor >= 4) & (rueck >= 4)

def verschachtelt(P, n, gewicht=None):
    """Poisson-Auswahl mit schrumpfendem Abstand"""
    ord_ = rng.permutation(len(P)); P = P[ord_]; offen = np.ones(len(P), bool); wahl = []; r = np.ptp(P, axis=0).max() / 12; baum = None
    while len(wahl) < n and r > 1e-6:
        kand = np.flatnonzero(offen)
        if wahl: d, _ = cKDTree(P[wahl]).query(P[kand], distance_upper_bound=r, workers=-1); kand = kand[~np.isfinite(d)]
        gitter = {}; Q = np.floor(P[kand] / r).astype(int); r2 = r * r; nah = [(a, b, c) for a in (-1, 0, 1) for b in (-1, 0, 1) for c in (-1, 0, 1)]
        for j, q in zip(kand, map(tuple, Q)):
            p = P[j]; ok = True
            for o in nah:
                for e in gitter.get((q[0] + o[0], q[1] + o[1], q[2] + o[2]), ()):
                    z = P[e]; 
                    if (p[0] - z[0]) ** 2 + (p[1] - z[1]) ** 2 + (p[2] - z[2]) ** 2 < r2: ok = False; break
                if not ok: break
            if ok: gitter.setdefault(q, []).append(j); wahl.append(j); offen[j] = False
            if len(wahl) >= n: break
        r *= .8
    return ord_[np.array(wahl)]

def striche(P, N):
    """Richtung der schwächsten Krümmung, über die Nachbarn geglättet; als Winkel 0…1 in der Grundachse des Schattierers"""
    U = np.cross(N, np.where(np.abs(N[:, 1:2]) > .9, [[1., 0, 0]], [[0, 1., 0]])); U /= np.linalg.norm(U, axis=1, keepdims=True) + 1e-12; V = np.cross(N, U); _, nb = cKDTree(P).query(P, k=20, workers=-1)
    dP = P[nb] - P[:, None]; dN = N[nb] - N[:, None]; a = np.einsum('nki,ni->nk', dP, U); b = np.einsum('nki,ni->nk', dP, V); l = np.sqrt(a * a + b * b) + 1e-12; k = np.linalg.norm(dN, axis=2) / l; w = np.arctan2(b, a)
    X = -(k * np.cos(2 * w)).sum(1); Y = -(k * np.sin(2 * w)).sum(1); t = .5 * np.arctan2(Y, X); st = np.hypot(X, Y); D = U * np.cos(t)[:, None] + V * np.sin(t)[:, None]
    for _ in range(4):
        E = D[nb] * np.sign(np.einsum('nki,ni->nk', D[nb], D))[..., None] * (st[nb] + 1e-6)[..., None]; D = E.sum(1); D -= N * (D * N).sum(1)[:, None]; D /= np.linalg.norm(D, axis=1, keepdims=True) + 1e-12
    return (np.arctan2((D * V).sum(1), (D * U).sum(1)) / np.pi) % 1

def okta(N):
    n = N / (np.abs(N).sum(1, keepdims=True) + 1e-12); u = n[:, :2].copy(); m = n[:, 2] < 0; u[m] = (1 - np.abs(n[m][:, 1::-1])) * np.where(n[m][:, :2] >= 0, 1, -1); return np.round((u * .5 + .5) * 255).astype(np.uint8)

def drehung(g):
    x, y, z = np.radians(g[:3]); X = np.array([[1, 0, 0], [0, np.cos(x), -np.sin(x)], [0, np.sin(x), np.cos(x)]]); Y = np.array([[np.cos(y), 0, np.sin(y)], [0, 1, 0], [-np.sin(y), 0, np.cos(y)]]); Z = np.array([[np.cos(z), -np.sin(z), 0], [np.sin(z), np.cos(z), 0], [0, 0, 1]]); return (Y @ X @ Z) if len(g) < 4 else drehung([0, 0, g[3]]) @ Y @ X @ Z

def bauen(i, e, n=24000):
    datei = B / 'roh' / (e.get('datei') or f'{i}.glb'); sz = trimesh.load(datei, process=False); teile = [g for g in (sz.dump() if isinstance(sz, trimesh.Scene) else [sz]) if isinstance(g, trimesh.Trimesh) and len(g.faces)]
    def heisst(g): return (str(g.metadata.get('name', '')) + ' ' + str(getattr(getattr(g.visual, 'material', None), 'name', ''))).lower()
    teile = [g for g in teile if not any(w.lower() in heisst(g) for w in e.get('ohne', []))]; namen = []
    for g in teile:
        m = re.search(r'@([^@]+)@', str(g.metadata.get('name', ''))); t = m.group(1) if m else ''
        if t not in namen: namen.append(t)
        g.metadata['teil'] = namen.index(t)
    P, N, C, K = abtasten(teile, e.get('proben', 600000)); T = np.array([g.metadata['teil'] for g in teile])[K]
    for wort, f in e.get('faerben', {}).items():   # Bauteile nach ihrem Namen umfärben, zum Beispiel Glas dunkel
        q = np.array([wort.lower() in heisst(g) for g in teile])[K]; C[q] = [*(int(f[j:j + 2], 16) / 255 for j in (1, 3, 5)), 1]
    ok = C[:, 3] > e.get('klar', .35); P, N, C, T = P[ok], N[ok], C[ok], T[ok]
    if e.get('groesstes'):   # nur das größte zusammenhängende Stück: Maßwürfel und Krümel neben dem Scan fallen weg
        from scipy import ndimage; v = np.floor((P - P.min(0)) / (np.ptp(P, axis=0).max() / 110)).astype(int) + 1; G = np.zeros(v.max(0) + 2, bool); G[tuple(v.T)] = True; L, k = ndimage.label(G, np.ones((3, 3, 3))); l = L[tuple(v.T)]; ok = l == np.argmax(np.bincount(l)); P, N, C, T = P[ok], N[ok], C[ok], T[ok]
    if e.get('kasten'):   # Ausschnitt 0…1 je Achse: Boden und Sockel abschneiden
        lo, hi = P.min(0), P.max(0); q = (P - lo) / (hi - lo); a = np.array(e['kasten']); ok = ((q >= a[:3]) & (q <= a[3:])).all(1); P, N, C, T = P[ok], N[ok], C[ok], T[ok]
    # erst drehen: App hat y nach unten, z zum Betrachter
    R = drehung(e.get('dreh', [0, 0, 0])); P, N = P @ R.T, N @ R.T; lo, hi = np.quantile(P, .0002, 0), np.quantile(P, .9998, 0); ok = ((P >= lo - .02 * (hi - lo)) & (P <= hi + .02 * (hi - lo))).all(1); P, N, C, T = P[ok], N[ok], C[ok], T[ok]; lo, hi = P.min(0), P.max(0); P = (P - (lo + hi) / 2) / ((hi - lo).max() / 2)
    if e.get('hornlos'):   # Pferd aus dem Einhorn: alles nahe der Hornachse weg
        A, Bb = np.array([.735, .555]), np.array([.99, .78]); d = Bb - A; t = ((P[:, :2] - A) @ d) / (d @ d); ab = np.abs((P[:, 0] - A[0]) * d[1] - (P[:, 1] - A[1]) * d[0]) / np.linalg.norm(d); ok = ~((t > 0) & (ab < .05)); P, N, C, T = P[ok], N[ok], C[ok], T[ok]
    z, N, D = sehen(P, N); ok = z >= e.get('sicht', 2); P, N, C, T, D = P[ok], N[ok], C[ok], T[ok], D[ok]
    w = verschachtelt(P, n); Q = P[w]; _, zu = cKDTree(Q).query(P, workers=-1); m = len(Q); zahl = np.bincount(zu, minlength=m)[:, None] + 1e-9; mit = lambda X: np.stack([np.bincount(zu, X[:, j], minlength=m) for j in range(X.shape[1])], 1)
    gleich = (N * N[w][zu]).sum(1) > 0; nn = N * gleich[:, None]; NN = mit(nn); NN /= np.linalg.norm(NN, axis=1, keepdims=True) + 1e-12; F = np.clip(mit(C[:, :3]) / zahl, 0, 1)
    if e.get('farbe'):   # einfarbige Modelle: eigener Farbton, Helligkeit der Vorlage bleibt als Struktur
        h = F @ [.3, .6, .1]; h = np.clip(h / max(.05, np.median(h)), .55, 1.35); F = np.clip(np.array([int(e['farbe'][j:j + 2], 16) / 255 for j in (1, 3, 5)]) * h[:, None], 0, 1)
    for a, von, bis, f in e.get('verlauf', []):   # Farbe entlang einer Achse überblenden (nach dem Drehen, -1…1), zum Beispiel Mähne
        t = np.clip((Q[:, a] - von) / (bis - von), 0, 1)[:, None]; t = t * t * (3 - 2 * t); h = F @ [.3, .6, .1]; h = np.clip(h / max(.05, np.median(h)), .45, 1.4)[:, None]; F = F * (1 - t) + np.clip(np.array([int(f[j:j + 2], 16) / 255 for j in (1, 3, 5)]) * h, 0, 1) * t
    h = np.median(F @ [.3, .6, .1]); ziel = e.get('hell', .5); g = np.log(max(ziel, h if h > ziel else ziel)) / np.log(max(.04, min(.96, h))) if h < ziel else 1; F = F ** np.clip(g, .5, 1); gr = F.mean(1, keepdims=True); F = np.clip(gr + (F - gr) * e.get('satt', 1.18), 0, 1)
    S = striche(Q, NN); Q = Q * [1, -1, 1]; NN = NN * [1, -1, 1]   # Spiegeln dreht den Strichwinkel um: neu in der App-Achse ausdrücken
    S = striche(Q, NN); O = np.empty(m, dtype=[('p', '<u2', 3), ('n', 'u1', 2), ('c', 'u1', 3), ('s', 'u1')]); O['p'] = np.round((Q * .5 + .5) * 65535); O['n'] = okta(NN); O['c'] = np.round(F * 255); O['s'] = np.minimum(127, np.round(S * 127)).astype(int) + 128 * (np.bincount(zu, D.astype(float), minlength=m) / zahl[:, 0] > .5)   # oberstes Bit: dünne Fläche, von beiden Seiten sichtbar
    (B / 'fertig').mkdir(exist_ok=True); TT = T[w]; ORT = {}
    if len(namen) > 1:   # Teilnummer je Punkt hinten anhängen; Ort des Schilds: gut sichtbarer Punkt nahe der Teilmitte
        for j, nm in enumerate(namen):
            q = np.flatnonzero(TT == j)
            if len(q): v = Q[q]; k = q[np.argmin(np.linalg.norm(v - v.mean(0), axis=1) - .25 * v[:, 2])]; ORT[nm] = [round(float(x), 3) for x in Q[k]]
        with open(B / 'fertig' / f'{i}.bin', 'wb') as d: d.write(O.tobytes()); d.write(TT.astype(np.uint8).tobytes())
        json.dump(dict(teile=namen, ort=ORT), open(B / 'fertig' / f'{i}.json', 'w'), ensure_ascii=False)
    else: O.tofile(B / 'fertig' / f'{i}.bin')
    return Q, NN, F

def blick(Q, N, F, yaw=0, gr=300, kipp=.15):
    from PIL import Image
    a, b = np.cos(yaw), np.sin(yaw); R = np.array([[a, 0, b], [0, 1, 0], [-b, 0, a]]); c, d = np.cos(kipp), np.sin(kipp); R = np.array([[1, 0, 0], [0, c, d], [0, -d, c]]) @ R; P, M = Q @ R.T, N @ R.T; L = np.array([-.46, -.74, .5]); h = .3 + .75 * np.clip(M @ L / np.linalg.norm(L), 0, 1); o = np.argsort(P[:, 2]); X = ((P[:, 0] * .46 + .5) * gr).astype(int); Y = ((P[:, 1] * .46 + .5) * gr).astype(int); bild = np.full((gr, gr, 3), 235, np.uint8); f = np.clip(F * h[:, None] * 255, 0, 255).astype(np.uint8)
    for e in (o[M[o, 2] > -.1],):
        for dx in range(3):
            for dy in range(3): bild[np.clip(Y[e] + dy, 0, gr - 1), np.clip(X[e] + dx, 0, gr - 1)] = f[e]
    return Image.fromarray(bild)

def raster(Q, N, F, name, gr=620):
    from PIL import Image, ImageDraw
    o = Image.new('RGB', (gr * 2 + 10, gr + 16), '#fff')
    for j, (y, k) in enumerate(((0, 0), (1.5708, 0))):
        b = blick(Q, N, F, y, gr, k); d = ImageDraw.Draw(b)
        for v in np.arange(-1, 1.01, .25): p = (v * .46 + .5) * gr; f = '#f00' if abs(v) < .01 else '#8899ff'; d.line((p, 0, p, gr), fill=f); d.line((0, p, gr, p), fill=f); d.text((p + 1, 0), f'{v:g}', fill='#000'); d.text((0, p + 1), f'{v:g}', fill='#000')
        o.paste(b, (j * (gr + 10), 0))
    ImageDraw.Draw(o).text((4, gr + 2), name + '   links: x/y von vorn   rechts: z/y (nach rechts = zum Betrachter)', fill='#000'); return o

if __name__ == '__main__':
    from PIL import Image, ImageDraw
    K = json.load(open(B / 'werk' / 'formen.json')); ids = sys.argv[1:] or list(K); reihen = []
    for i in ids:
        try: Q, N, F = bauen(i, K[i], K[i].get('n', 24000)); V = [blick(Q, N, F, y) for y in (0, -.6, -1.5708, 3.1416)]; print(i, len(Q), (np.ptp(Q, axis=0)).round(2), flush=True)
        except Exception as e: print('FEHLER', i, repr(e)[:200], flush=True); continue
        o = Image.new('RGB', (4 * 304, 320), '#fff'); [o.paste(v, (j * 304, 0)) for j, v in enumerate(V)]; ImageDraw.Draw(o).text((6, 303), i, fill='#000'); (B / 'blick').mkdir(exist_ok=True); o.save(B / 'blick' / f'{i}.jpg', quality=88); (B / 'raster').mkdir(exist_ok=True); raster(Q, N, F, i).save(B / 'raster' / f'{i}.jpg', quality=82)
