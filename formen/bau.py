"""Baut aus fertig/*.bin und katalog.py den Katalog der App: app/formen.js und app/formen/*.bin   (python bau.py)"""
import json, re, pathlib, shutil, struct, zlib, sys
import numpy as np
H = pathlib.Path(__file__).parent; sys.path.insert(0, str(H)); import katalog
A = json.load(open(H / 'auswahl.json', encoding='utf8')); F = json.load(open(H / 'formen.json', encoding='utf8')); ZIEL = H.parent / 'app' / 'formen'; ZIEL.mkdir(exist_ok=True)
FREI = {'iss', 'hubble', 'webb', 'voyager', 'astronaut', 'virus', 'dna'}; BP = {'organe', 'verdauung', 'herz', 'lunge', 'nieren'}; NASA = {'iss', 'mondlander', 'hubble', 'webb', 'voyager'}; T = np.dtype([('p', '<u2', 3), ('n', 'u1', 2), ('c', 'u1', 3), ('s', 'u1')])
def quelle(i):
    if i in BP: return ['BodyParts3D, © The Database Center for Life Science', 'CC BY 4.0', 'https://dbarchive.biosciencedbc.jp/en/bodyparts3d/']
    if i in NASA: return ['NASA', 'gemeinfrei', 'https://github.com/nasa/NASA-3D-Resources']
    a = A[F[i].get('datei', i + '.glb')[:-4]]; assert a['lizenz'] in ('CC-BY-4.0', 'CC0-1.0'), (i, a); return [f"{a['titel']} von {a['urheber']}", a['lizenz'].replace('CC-BY-4.0', 'CC BY 4.0').replace('CC0-1.0', 'CC0'), a['quelle']]
K = {}; weg = []; groesse = 0
for i, k in katalog.K.items():
    roh = (H / 'fertig' / f'{i}.bin').read_bytes(); j = H / 'fertig' / f'{i}.json'; t = json.load(open(j, encoding='utf8')) if j.exists() else None; n = len(roh) // (13 if t else 12); O = np.frombuffer(roh[:n * 12], T); P = O['p'] / 65535 * 2 - 1; pk = {}
    for nm, (x, y) in k['punkte'].items():   # Tiefe: vorderster Punkt nahe der Stelle
        d = np.hypot(P[:, 0] - x, P[:, 1] - y); q = np.flatnonzero(d < max(.035, np.sort(d)[25])); 
        if d.min() > .12: weg.append((i, nm, round(float(d.min()), 2)))
        v = q[np.argmax(P[q, 2] - d[q])]; pk[nm] = [round(float(z), 3) for z in P[v]]
    if t:   # Beschriftungspunkt: mitten auf dem Stück, das man in der besten Ansicht wirklich sieht, nicht der Schwerpunkt irgendwo im Inneren
        teil = np.frombuffer(roh[n * 12:n * 13], 'u1'); import richten as RI; V = P @ RI.rot([('y', np.degrees(float(k['dreh']))), ('x', np.degrees(float(k['kipp'])))]).T; gx, gy = ((V[:, 0] + 1.5) * 26).astype(int), ((V[:, 1] + 1.5) * 26).astype(int); vorn = {}
        for q in np.argsort(V[:, 2]): vorn[(gx[q], gy[q])] = V[q, 2]
        sicht = np.array([V[q, 2] > vorn[(gx[q], gy[q])] - .07 for q in range(n)]); pk = {}
        for nr, nm in enumerate(t['teile']):
            I = np.flatnonzero((teil == nr) & sicht); J = I if len(I) > 25 else np.flatnonzero(teil == nr); m = np.median(V[J][:, :2], 0); d = np.hypot(*(V[J][:, :2] - m).T); pk[nm] = [round(float(z), 3) for z in P[J[np.argmin(d)]]]
    K[i] = dict(n=k['name'], w=k['worte'], k=k['kipp'], d=k['dreh'], p=pk, g=[round(float(v), 2) for v in np.abs(P).max(0)], q=quelle(i), **({'t': t['teile']} if t else {})); K[i].update({'perle': 1} if F[i].get('n') else {}); K[i].update({'frei': 1} if i in FREI else {}); K[i]['k'] = float(k['kipp']); K[i]['d'] = float(k['dreh'])
    (ZIEL / f'{i}.bin').write_bytes(roh); groesse += len(zlib.compress(roh, 9))
# Zweite Ladung: liegt auf einem Server und kommt erst aufs Handy, wenn sie gebraucht wird
import richten
A2 = json.load(open(H / 'auswahl2.json', encoding='utf8')); ST = json.load(open(H / 'geprueft.json', encoding='utf8')); W = {z.split('|')[0]: z.strip().split('|') for z in open(H / 'wahl.txt', encoding='utf8') if '|' in z}; FERN = H / 'fern'; FERN.mkdir(exist_ok=True); nah = set(K); RAUS = set((H / 'raus.txt').read_text(encoding='utf8').split()) if (H / 'raus.txt').exists() else set()
UM = {'gepard': 'leopard', 'krabbe': 'winkerkrabbe', 'tausendfuessler': 'hundertfuesser', 'habicht': 'bussard', 'salamander': 'molch', 'burjkhalifa': 'wolkenkratzer'}   # die Kennung muss stimmen, Claude wählt danach aus
PLANET = {'erde': ('Erde', 'erde weltkugel erdkugel kontinent kontinente'), 'mond': ('Mond', 'mond vollmond mondphasen mondes'), 'mars': ('Mars', 'mars'), 'jupiter': ('Jupiter', 'jupiter'), 'saturn': ('Saturn', 'saturn saturns saturnringe'), 'uranus': ('Uranus', 'uranus'), 'neptun': ('Neptun', 'neptun'), 'venus': ('Venus', 'venus'), 'merkur': ('Merkur', 'merkur'), 'sonne': ('Sonne', 'sonne sonnenflecken')}
KOPF = re.compile(r'^(Kopf|Schnabel|Auge|Schnauze|Maul|Stirn|Rüssel|Nase|Horn|Hörner|Fühler|Kamm|Ohr|Ohren|Scheren?|Linke Schere|Rechte Schere|Helmspitze|Augenstiel)$'); SCHWANZ = re.compile(r'^(Schwanz|Schwanzflosse|Schwanzfedern|Schweif|Schwanzspitze|Hinterleib|Schleppe)$'); STEHT = {'seepferdchen', 'krabbe', 'seestern', 'zecke', 'foetus', 'embryo', 'teddy', 'schneemann', 'tutanchamun', 'urmensch'}
UMKEHREN = {'klavier', 'fluegel', 'hammerhai', 'stegosaurus', 'nashornkaefer', 'marienkaefer'}
def ausrichten(i, p, st):   # lange Achse quer zum Blick; Tiere schauen alle nach rechts, damit sie nebeneinander zusammenpassen
    P, N, C, S = richten.lies(p); st = {a: np.array(b, float) for a, b in st.items()}; h = P[:, [0, 2]] - P[:, [0, 2]].mean(0); w, v = np.linalg.eigh(h.T @ h); kopf = [b for a, b in st.items() if KOPF.match(a)]; tier = bool(kopf) and i not in STEHT; schwanz = [b for a, b in st.items() if SCHWANZ.match(a)]
    if i in UMKEHREN:
        P, N = P * [-1, 1, -1], N * [-1, 1, -1]; st = {a: b * [-1, 1, -1] for a, b in st.items()}; h = h * -1; kopf = [b for a, b in st.items() if KOPF.match(a)]; schwanz = [b for a, b in st.items() if SCHWANZ.match(a)]
        if i in ('nashornkaefer', 'kolibri', 'marienkaefer', 'zecke'): return P, N, C, S, {a: [round(float(z), 3) for z in b] for a, b in st.items()}
        tier = False
    if i in STEHT or not (w[1] / max(w[0], 1e-9) > (1.5 if tier else 2.6)): return P, N, C, S, {a: [round(float(z), 3) for z in b] for a, b in st.items()}
    a = np.arctan2(v[1, 1], v[0, 1]); a = (a + np.pi / 2) % np.pi - np.pi / 2
    if tier: r = np.mean(kopf, 0) - (np.mean(schwanz, 0) if schwanz else np.zeros(3)); a += np.pi * (np.cos(a) * r[0] + np.sin(a) * r[2] < 0)
    elif abs(a) < np.radians(12): a = 0
    R = np.array([[np.cos(a), 0, np.sin(a)], [0, 1, 0], [-np.sin(a), 0, np.cos(a)]]); P, N = P @ R.T, N @ R.T; u, o = P.min(0), P.max(0); m = (o - u).max() / 2; return (P - (u + o) / 2) / m, N, C, S, {t: [round(float(z), 3) for z in (R @ b - (u + o) / 2) / m] for t, b in st.items()}
for p in sorted((H / 'fertig2').glob('*.bin')):
    i = p.stem
    if i in nah or i in RAUS: continue
    P = richten.lies(p)[0]; g = [round(float(v), 2) for v in np.abs(P).max(0)]
    if i in PLANET: n, w = PLANET[i]; K[i] = dict(n=n, w=w.split(), k=-.2, d=-.45, p={}, g=g, q=['Solar System Scope', 'CC BY 4.0', 'https://www.solarsystemscope.com/textures/'], frei=1, f=1); (FERN / p.name).write_bytes(p.read_bytes()); continue
    if i not in W or i not in ST or 'FALSCH' in ST[i]: continue
    a = A2[i]; assert a['lizenz'] in ('CC-BY-4.0', 'CC0-1.0'), (i, a); o = i; i = UM.get(i, i); P, N, C, S, st2 = ausrichten(o, p, ST[o]); g = [round(float(v), 2) for v in np.abs(P).max(0)]; K[i] = dict(n=W[o][3], w=W[o][4].split(), k=richten.kipp(P), d=-.45, p=st2, g=g, q=[f"{a['titel']} von {a['urheber']}", a['lizenz'].replace('CC-BY-4.0', 'CC BY 4.0').replace('CC0-1.0', 'CC0'), a['quelle']], f=1); K[i].update({'perle': 1} if F.get(o, {}).get('n', 0) >= 30000 else {}); richten.schreib(FERN / f'{i}.bin', P, N, C, S)
# Feinschliff an einzelnen Formen: weniger Adern und farbige Iris beim Auge, geschwungene Arme beim Oktopus
def auge(A, stellen):
    P = A['p'] / 32767.5 - 1; C = A['c'].astype(float); r = np.hypot(P[:, 0], P[:, 1]); vorn = P[:, 2] > 0; iris = vorn & (r < .43); w = ~iris; grau = C[w].mean(1, keepdims=True)
    hell = np.array([240, 233, 226.]) * (.82 + .18 * np.clip(grau / 170, 0, 1.1)); C[w] = hell * .86 + C[w] * .14
    t = np.arctan2(P[:, 1], P[:, 0]); faser = .5 + .5 * np.sin(t * 47 + np.sin(t * 13) * 2.2); u = np.clip((r - .15) / .28, 0, 1)[:, None]; F = np.array([214, 158, 66.]) * (1 - u) ** 1.6 + np.array([46, 138, 168.]) * (1 - (1 - u) ** 1.6); F *= (.72 + .5 * faser)[:, None]; F *= np.where(r > .385, .38, 1)[:, None]
    C[iris] = F[iris]; C[vorn & (r < .15)] = (7, 8, 10); A['c'] = np.clip(C, 0, 255).astype('u1'); return A, stellen
def oktopus(A, stellen):   # die Beschriftungspunkte wandern mit
    n = len(A); P = np.concatenate([(A['p'] / 32767.5 - 1).astype(float), np.array(list(stellen.values()), float)]); u = np.clip((P[:, 1] + .12) / 1.0, 0, 1); z0 = .02; x, z = P[:, 0], P[:, 2] - z0; r = np.hypot(x, z); w = np.arctan2(z, x); arm = np.round(w / (np.pi / 4)); s = np.where(arm % 2 == 0, 1., -1.)
    w2 = w + s * (.75 * u ** 2 - .9 * u ** 4); r2 = r * (1 + .1 * np.sin(u * np.pi * 1.3)); y2 = P[:, 1] - .62 * u ** 3 + .1 * np.sin(u * 6.5 + arm) * u
    Q = np.stack([np.cos(w2) * r2, y2, np.sin(w2) * r2 + z0], 1); m = u > 0; P[m] = Q[m]; mi = (P[:n].max(0) + P[:n].min(0)) / 2; P -= mi; P /= np.abs(P[:n]).max(); A['p'] = np.clip((P[:n] + 1) * 32767.5, 0, 65535).astype('<u2'); return A, {k: [round(float(e), 3) for e in v] for k, v in zip(stellen, P[n:])}
for i, f in (('auge', auge), ('oktopus', oktopus)):
    p = (ZIEL if i in nah else FERN) / f'{i}.bin'; B = np.fromfile(p, T); B, K[i]['p'] = f(B, K[i]['p']); B.tofile(p)
    K[i]['g'] = [round(float(v), 2) for v in np.abs(B['p'] / 32767.5 - 1).max(0)]
import shutil
for i in ('erde',): shutil.copy(FERN / f'{i}.bin', ZIEL / f'{i}.bin'); K[i].pop('f', None); nah.add(i)   # gehört zur großen Reise, soll ohne Netz gehen
LEB = json.load(open(H / 'leben.json', encoding='utf8'))
for i, e in json.load(open(H / 'leuchten.json', encoding='utf8')).items(): K[i]['e'] = e   # was in echt leuchtet: Ort, Umkreis, Farbe
for i in K:
    if i in LEB: K[i]['l'] = LEB[i]   # wie sich die Form bewegt: Art, Tempo, Stärke (app/leben.js)
    if K[i].get('f'): K[i]['f'] = format(zlib.crc32((FERN / f'{i}.bin').read_bytes()) & 0xffffff, 'x')   # Fassung, damit kein Handy eine alte Datei behält
for f in FERN.glob('*.bin'):
    if f.stem not in K or f.stem in nah: f.unlink()
for f in ZIEL.glob('*.bin'):
    if f.stem not in nah: f.unlink()
(H.parent / 'app' / 'formen.js').write_text('/* Erzeugt von formen/bau.py. n Name, w Suchwörter, k Kipp, d Drehung, p Stellen, g halbe Ausdehnung, t Teile, q Urheber/Lizenz/Quelle */\nwindow.FORMEN = ' + json.dumps(K, ensure_ascii=False, separators=(',', ':')) + ';\nwindow.FORMEN_ORT = "";\n', encoding='utf8', newline='\n')
print(len(K), 'Formen,', round(groesse / 1e6, 1), 'MB gepackt; Stellen neben dem Körper:', weg)
