"""Packt Bilder zu einer animierten WebP. Jedes Bild enthält nur die Kacheln, die sich sichtbar geändert haben.

Der übliche Packer übersieht langsame Farbwechsel und lässt dabei Kanten stehen. Hier zählt deshalb je Kachel
auch die mittlere Änderung, seit sie zuletzt gespeichert wurde.
"""
import io, struct
import numpy as np
from PIL import Image

K = 16      # Kachelgröße in Pixeln


def _stueck(name, daten):
    return name + struct.pack('<I', len(daten)) + daten + b'\0' * (len(daten) & 1)


def _drei(n):
    return struct.pack('<I', int(n))[:3]


def _inhalt(datei):
    """Bild- und Alphadaten eines einzelnen WebP, ohne die Hülle."""
    o, i = b'', 12
    while i < len(datei):
        name, n = datei[i:i + 4], struct.unpack('<I', datei[i + 4:i + 8])[0]
        if name in (b'ALPH', b'VP8 ', b'VP8L'):
            o += _stueck(name, datei[i + 8:i + 8 + n])
        i += 8 + n + (n & 1)
    return o


def packen(bilder, dauer, guete, spitze=40, mittel=1.8):
    """bilder: gleich große RGBA-Bilder. dauer: Millisekunden je Bild. Gibt den Dateiinhalt zurück."""
    b, h = bilder[0].size
    zh, zb = -(-h // K), -(-b // K)
    form = np.asarray(bilder[0])[..., 3] > 0                        # die Außenform bleibt immer gleich
    gesendet, teile = None, []
    for bild in bilder:
        a = np.asarray(bild)
        if gesendet is None:
            x0, y0, x1, y1, stueck, gesendet = 0, 0, b, h, bild, a.copy()
        else:
            d = np.abs(a[..., :3].astype(np.int16) - gesendet[..., :3]).max(2) * form
            d = np.pad(d, ((0, zh * K - h), (0, zb * K - b))).reshape(zh, K, zb, K)
            neu = (d.max((1, 3)) > spitze) | (d.mean((1, 3)) > mittel)
            if not neu.any():
                teile[-1][1] += dauer
                continue
            ys, xs = np.where(neu)
            x0, y0, x1, y1 = xs.min() * K, ys.min() * K, min(b, (xs.max() + 1) * K), min(h, (ys.max() + 1) * K)
            gross = np.kron(neu, np.ones((K, K), bool))[:h, :b]
            gesendet[gross] = a[gross]
            # Die ausgelassenen Kacheln werden durchsichtig und weichgezeichnet: billig zu speichern, ohne Kanten an den Nachbarn
            s = np.asarray(bild.convert('RGB').resize((zb * 2, zh * 2), Image.BOX).resize((b, h), Image.BICUBIC))
            s = np.dstack([np.where(gross[..., None], a[..., :3], s), a[..., 3] * gross])
            stueck = Image.fromarray(s[y0:y1, x0:x1], 'RGBA')
        f = io.BytesIO()
        stueck.save(f, 'WEBP', quality=guete, method=5, alpha_quality=100, exact=True)
        teile.append([(x0, y0, x1 - x0, y1 - y0), dauer, _inhalt(f.getvalue())])
    o = _stueck(b'VP8X', bytes([0x12, 0, 0, 0]) + _drei(b - 1) + _drei(h - 1)) + _stueck(b'ANIM', struct.pack('<IH', 0, 0))
    for (x, y, w, z), ms, daten in teile:
        o += _stueck(b'ANMF', _drei(x // 2) + _drei(y // 2) + _drei(w - 1) + _drei(z - 1) + _drei(ms) + b'\0' + daten)
    return b'RIFF' + struct.pack('<I', len(o) + 4) + b'WEBP' + o
