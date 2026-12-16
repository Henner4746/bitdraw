"""Setzt aus BodyParts3D (CC BY 4.0) farbige Körpermodelle mit benannten Teilen zusammen."""
import pathlib, csv, collections, trimesh, numpy as np
B = pathlib.Path.home() / 'pixel-formen' / 'roh'; D = B / 'bp' / 'partof_BP3D_4.0_obj_99'; E = collections.defaultdict(list)
for z in open(B / 'partof_element_parts.txt', encoding='utf8'): q = z.rstrip('\n').split('\t'); E[q[0]].append(q[2]) if len(q) > 2 else None
def lungenhuelle(m):   # Die Sammlung enthält nur Bronchien und Gefäße. Die Hülle entsteht aus dem Raum, den sie füllen.
    from scipy import ndimage as n; from skimage.measure import marching_cubes
    g = 3.; p = m.sample(60000); lo = p.min(0) - 60; G = np.zeros(np.ceil((p.max(0) + 60 - lo) / g).astype(int), bool); G[tuple(((p - lo) / g).astype(int).T)] = True
    zu = n.distance_transform_edt(~G) * g < 30; zu = n.distance_transform_edt(zu) * g > 21; f = n.gaussian_filter(zu.astype(float), 3.2); v, q, *_ = marching_cubes(f, .5); h = trimesh.Trimesh(v * g + lo, q[:, ::-1], process=False); return max(h.split(only_watertight=False), key=lambda t: len(t.faces))
W = {   # Name: (FMA-Nummer, Farbe)
 'organe': [('Luftröhre', 'FMA7394', '#e9dcc3'), ('Rechte Lunge', 'FMA7309', '#e59a98'), ('Linke Lunge', 'FMA7310', '#e59a98'), ('Herz', 'FMA7088', '#c8202c'), ('Leber', 'FMA7197', '#8e3522'), ('Gallenblase', 'FMA7202', '#5f9a3c'), ('Magen', 'FMA7148', '#e8a27c'), ('Bauchspeicheldrüse', 'FMA7198', '#eccb6a'), ('Dickdarm', 'FMA7201', '#c97a62'), ('Dünndarm', 'FMA7200', '#efb29c'), ('Niere rechts', 'FMA7204', '#8d2f3c'), ('Niere links', 'FMA7205', '#8d2f3c'), ('Harnblase', 'FMA15900', '#e6c65a')],
 'verdauung': [('Speiseröhre', 'FMA7131', '#e08d7a'), ('Magen', 'FMA7148', '#e8a27c'), ('Leber', 'FMA7197', '#8e3522'), ('Gallenblase', 'FMA7202', '#5f9a3c'), ('Bauchspeicheldrüse', 'FMA7198', '#eccb6a'), ('Dünndarm', 'FMA7200', '#efb29c'), ('Dickdarm', 'FMA7201', '#c0624e')],
 'herz': [('Herzkranzgefäße', 'FMA50039+FMA50040', '#ff8f5a'), ('Aorta', 'FMA3734', '#e03a34'), ('Lungenarterie', 'FMA8612+FMA50873+FMA50872', '#4c74c8'), ('Obere Hohlvene', 'FMA4720', '#3d63b8'), ('Rechter Vorhof', 'FMA7096', '#a8415a'), ('Linker Vorhof', 'FMA7097', '#d4503f'), ('Rechte Kammer', 'FMA7098', '#b93a3c'), ('Linke Kammer', 'FMA7101', '#cf2d30')],
 'lunge': [('Luftröhre', 'FMA7394', '#efe3cc'), ('Rechte Lunge', 'FMA7309', '#ea9c9a'), ('Linke Lunge', 'FMA7310', '#e68f8f'), ('Zwerchfell', 'FMA13295', '#a8483c')],
 'nieren': [('Rechte Niere', 'FMA7204', '#a33a46'), ('Linke Niere', 'FMA7205', '#a33a46'), ('Harnblase', 'FMA15900', '#e6c65a'), ('Harnleiter rechts', 'FMA15571', '#eccb8a'), ('Harnleiter links', 'FMA15572', '#eccb8a'), ('Aorta', 'FMA3789', '#e03a34'), ('Untere Hohlvene', 'FMA10951', '#4c74c8')],
}
for name, L in W.items():
    S = trimesh.Scene(); da = set()
    for nm, fma, farbe in L:
        ms = [trimesh.load(D / f'{f}.obj', process=False, force='mesh') for n in fma.split('+') for f in E[n] if (D / f'{f}.obj').exists() and f not in da]; da.update(f for n in fma.split('+') for f in E[n])
        if not ms: print(name, 'fehlt', nm, fma); continue
        m = trimesh.util.concatenate([trimesh.Trimesh(q.vertices, q.faces, process=False) for q in ms])
        if 'Lunge' in nm and 'arterie' not in nm: m = lungenhuelle(m)
        m.visual = trimesh.visual.TextureVisuals(material=trimesh.visual.material.PBRMaterial(name=nm, baseColorFactor=[int((int(farbe[j:j+2], 16) / 255) ** 2.2 * 255) for j in (1, 3, 5)] + [255])); S.add_geometry(m, geom_name=f'@{nm}@', node_name=f'@{nm}@'); print(name, nm, len(ms), len(m.faces), m.bounds.round(0).tolist())
    S.export(B / f'{name}.glb')
