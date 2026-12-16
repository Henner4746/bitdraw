"""Baut das App-Symbol: ein B aus leuchtenden Punkten, das sich nach oben rechts in Teilchen auflöst. python android/symbol.py"""
import math, random
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageChops
H = Path(__file__).parent; S = 432; F = 4; N = S * F; random.seed(7)
import glob, io
from fontTools.ttLib import TTFont
f = TTFont(H.parent / 'app/fonts/overpass-latin-800-normal.woff2'); f.flavor = None; b = io.BytesIO(); f.save(b); b.seek(0)
font = ImageFont.truetype(b, int(N * .54)); m = Image.new('L', (N, N)); d = ImageDraw.Draw(m); x0, y0, x1, y1 = d.textbbox((0, 0), 'B', font=font); d.text((N / 2 - (x0 + x1) / 2 - N * .012, N / 2 - (y0 + y1) / 2), 'B', font=font, fill=255); M = m.load()
C = [(58, 140, 255), (255, 178, 64), (255, 84, 70)]
def farbe(u):
    u = max(0, min(1.999, u * 2)); j = int(u); t = u - j; return tuple(round(C[j][k] + (C[min(2, j + 1)][k] - C[j][k]) * t) for k in range(3))
punkte = Image.new('RGB', (N, N)); p = ImageDraw.Draw(punkte); r = N * .0205
for j in range(int(N / (r * .866)) + 1):
    for i in range(int(N / r) + 1):
        x = (i + (j & 1) / 2) * r; y = j * r * .866
        if x >= N or y >= N or M[x, y] < 128: continue
        u, v = x / N, y / N; weg = max(0, (u - v) - .07) * 4.6; z = random.random()
        X, Y, g, a = x, y, r * .485, 1
        if z < weg * .75: q = weg * random.random() ** 1.5 * N * .12; X += q * (.8 + .4 * random.random()); Y -= q * (.7 + .5 * random.random()); g *= .35 + .55 * random.random(); a = .95
        c = farbe(((u - .33) * .8 + (v - .3) * .35) / .42); s = .84 + .3 * random.random(); c = tuple(min(255, round(w * s * a)) for w in c); p.ellipse((X - g, Y - g, X + g, Y + g), fill=c)
punkte = punkte.resize((S, S), Image.LANCZOS); glut = ImageChops.add(punkte.filter(ImageFilter.GaussianBlur(7)), punkte.filter(ImageFilter.GaussianBlur(26)))
grund = Image.new('RGB', (S, S)); G = grund.load()
for y in range(S):
    for x in range(S): k = max(0, 1 - math.hypot(x - S * .5, y - S * .5) / (S * .52)) ** 1.5; G[x, y] = tuple(round(a + (b - a) * k) for a, b in zip((5, 7, 20), (34, 48, 110)))
bild = ImageChops.lighter(ImageChops.add(grund, glut.point(lambda v: int(v * .3))), punkte); bild = ImageChops.add(bild, punkte.point(lambda v: int(v * .28))); bild.save(H / 'res/mipmap-xxxhdpi/symbol_grund.png'); e = Image.new('L', (S, S)); 
k = bild.crop((72, 72, 360, 360)); rund = Image.new('L', k.size); ImageDraw.Draw(rund).ellipse((0, 0, 287, 287), fill=255); o = Image.new('RGB', (700, 320), '#d8dbe2'); o.paste(k, (16, 16), rund); klein = k.resize((96, 96), Image.LANCZOS); o.paste(klein, (340, 100), rund.resize((96, 96))); w = k.resize((48, 48), Image.LANCZOS); o.paste(w, (480, 130), rund.resize((48, 48))); o.save(H.parent / 'ausgabe/nacht/symbol.png'); bild.resize((512, 512), Image.LANCZOS).save(H.parent / 'ausgabe/nacht/symbol-512.png')
