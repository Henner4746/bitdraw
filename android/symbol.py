"""Erzeugt das App-Symbol: ein Saturn aus Punkten (Vektorgrafik)."""
import math, os
P = {}
def punkt(f, x, y, r): P.setdefault(f, []).append(f'M{x-r:.2f},{y:.2f}a{r:.2f},{r:.2f} 0 1,0 {2*r:.2f},0a{r:.2f},{r:.2f} 0 1,0 {-2*r:.2f},0')
R, w = 14.5, math.radians(-22)
for i in range(-9, 10):
    for j in range(-9, 10):
        x, y = (i + (j % 2) / 2) * 2.15, j * 1.87
        if math.hypot(x, y) > R - .6: continue
        v = y * math.cos(w) - x * math.sin(w)            # quer zu den Bändern
        l = max(0, (-x * .55 - y * .35 + math.sqrt(max(0, R*R - x*x - y*y)) * .75) / R)
        punkt('#FFE9C4' if abs(v + 5) < 2 or abs(v - 7) < 1.5 else '#F0AE5C', 54 + x, 54 + y, .45 + .62 * min(1, l))
for r0, n, f, g in ((20.5, 62, '#FFF3DC', .85), (23.2, 70, '#FFE9C4', .95), (27.6, 82, '#A9B4D8', .8)):
    for k in range(n):
        a = 2 * math.pi * k / n; x, y = r0 * math.cos(a), r0 * math.sin(a) * .34
        if y < 0 and math.hypot(x, y) < R + .6: continue
        punkt(f, 54 + x * math.cos(w) - y * math.sin(w), 54 + x * math.sin(w) + y * math.cos(w), g)
o = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'res/drawable/saturn.xml')
open(o, 'w', encoding='utf8', newline='\n').write('<?xml version="1.0" encoding="utf-8"?>\n<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="108dp" android:height="108dp" android:viewportWidth="108" android:viewportHeight="108">\n' + ''.join(f'    <path android:fillColor="{f}" android:pathData="{"".join(d)}" />\n' for f, d in P.items()) + '</vector>\n')
