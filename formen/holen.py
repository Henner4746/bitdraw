"""Prüft und lädt die ausgewählten Modelle. Verworfen wird: andere Lizenz in der Datei, Hinweise auf fremde Herkunft, Spiele-Dateinamen."""
import json, requests, gzip, re, struct, pathlib, collections
from concurrent.futures import ThreadPoolExecutor
A = {m['u']: m for m in json.load(open('listen/gut.json'))}; K = json.load(open('listen/kand-g.json')); W = [z.rstrip('\n').split('|') for z in open('werk/wahl.txt', encoding='utf8') if z.strip()]
wer = {}; [wer.__setitem__(z[0], K[z[1]][int(z[2])]) for z in W if int(z[2]) < len(K[z[1]])]; HF = 'https://huggingface.co/datasets/allenai/objaverse/resolve/main/'; braucht = collections.defaultdict(list); [braucht[A[u]['p'].split('/')[1]].append(u) for u in wer.values()]; D = {}
def meta(t): d = json.loads(gzip.decompress(requests.get(f'{HF}metadata/{t}.json.gz', timeout=120).content)); return {u: d[u] for u in braucht[t]}
with ThreadPoolExecutor(6) as ex: [D.update(d) for d in ex.map(meta, list(braucht))]
FREMD = re.compile(r".{0,50}(?:ripp?ed|extracted from|from the (?:video ?)?game|not (?:my|mine)\b|i (?:don.?t|do not) own|did not (?:make|create)|didn.?t (?:make|create)|credits? (?:to|goes|:)|original (?:model|author|creator|by)|downloaded from|non.?commercial|not for (?:sale|commercial)|personal use|free model i|found (?:on|this)|blendswap|turbosquid|cgtrader|3d ?warehouse|free3d|unity asset|sketchup|all rights|belongs? to).{0,70}", re.I)
SPIEL = re.compile(r"^(?:CH_|SK_|SM_Env|NPC|MOB_|T_CH|WPN_|c_mob|npc_|mob_|chr_|Bip01_Prop)|_NPC_|_MOB_|minecraft|fortnite|pubg|roblox|daz|genesis ?[0-9]|millen", re.I); aus = {}; weg = []
def lad(z):
    i = z[0]; u = wer.get(i)
    if not u: return (i, 'Nummer fehlt')
    m = A[u]; be = re.sub(r'<[^>]+>|\s+', ' ', D[u].get('description') or ''); f = FREMD.search(be)
    if f: return (i, 'Text: ' + f.group(0)[:130])
    r = requests.get(HF + m['p'], timeout=300); b = r.content
    if b[:4] != b'glTF': return (i, 'Datei')
    j = json.loads(b[20:20 + struct.unpack('<I', b[12:16])[0]]); x = (j.get('asset') or {}).get('extras') or {}; liz = x.get('license', '').split(' ')[0]
    if liz not in ('CC-BY-4.0', 'CC0-1.0'): return (i, 'Lizenz ' + liz)
    n = [e.get('name', '') for k in ('nodes', 'meshes', 'materials') for e in j.get(k, [])]; s = next((e for e in n if SPIEL.search(e or '')), None)
    if s: return (i, 'Name: ' + s[:60])
    pathlib.Path(f'roh/{i}.glb').write_bytes(b); aus[i] = dict(u=u, n=m['n'], a=m['a'], l=m['l'], url=m['url'], p=m['p'], lizenz=liz, urheber=x.get('author', '').split(' (http')[0], titel=x.get('title', m['n']), quelle=x.get('source', m['url'])); return None
with ThreadPoolExecutor(6) as ex: weg = [e for e in ex.map(lad, W) if e]
S = json.load(open('listen/auswahl2.json')); S.update(aus); json.dump(S, open('listen/auswahl2.json', 'w'), ensure_ascii=False); print(len(aus), 'geladen;', len(weg), 'verworfen'); [print('  ', *e) for e in weg]
