"""Die Bilder der README, die ohne Rahmen direkt auf der Seite schweben: Kopf, Galerie, Nahaufnahme und Kapitelstreifen.

   python werkstatt/seite.py [kopf] [galerie] [nah] [bauplan] [mathe] [schluessel] [handy] [karte]

Motor und Baupläne sind die der App. Nur die Anordnung, der Hintergrund und die Kamera gibt es allein hier.
"""
import io, json, math, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from aufnehmen import ORT, AUS, ADRESSE, SEITE, sichern, werkstatt

NAME = 'BitDraw'
FPS = 12
DREH = 2.3                                          # Sekunden für eine Umdrehung in der Galerie
SCHRIFT = {g: str(ORT / f'app/fonts/overpass-latin-{g}-normal.woff2') for g in (400, 800)}
TINTE = {'dunkel': '#e6edf3', 'hell': '#1f2328'}
sanft = lambda t: t * t * (3 - 2 * t)


class Buehne:
    def __init__(self, browser, modus, b, h, staub=0):
        self.k = browser.new_context(viewport={'width': b, 'height': h}, device_scale_factor=2)
        self.s = s = self.k.new_page()
        self.b, self.h = b, h
        s.on('pageerror', lambda e: print('FEHLER', e))
        s.on('console', lambda m: print('KONSOLE', m.text[:300]) if m.type == 'error' else None)
        s.route('**/__buehne', lambda r: r.fulfill(body=(ORT / 'werkstatt/buehne.html').read_text('utf8'), content_type='text/html; charset=utf-8'))
        s.goto(ADRESSE + '__buehne')
        self.tu(f"await B.start('{modus}', {{ staub: {staub} }})")

    def tu(self, js):
        return self.s.evaluate('async () => { ' + js + ' }')

    def bild(self):
        return Image.open(io.BytesIO(self.s.screenshot())).convert('RGB').resize((self.b, self.h), Image.LANCZOS)

    def film(self, sek, ablauf=None, je=None):
        """ablauf: {Sekunde: JavaScript}, wird einmal ausgeführt. je: Funktion, die für jedes Bild JavaScript liefert."""
        ablauf, o = dict(ablauf or {}), []
        for i in range(round(sek * FPS)):
            t = i / FPS
            for wann in sorted(w for w in ablauf if t >= w - 1e-6):
                self.tu(ablauf.pop(wann))
            if je:
                self.tu(je(t))
            self.tu(f'B.takt({1 / FPS})')
            o.append(self.bild())
        return o

    def zu(self):
        self.k.close()


def ab(bilder, sek):
    """Der Film ist eine Schleife. Er beginnt dort, wo das Motiv steht: Das erste Bild sieht man auch ohne Bewegung."""
    n = round(sek * FPS)
    return bilder[n:] + bilder[:n]


def weich(bilder, rand=22, rund=False):
    """Was über den Bildrand hinausfliegt, verblasst dort, statt abgeschnitten zu werden. rund lässt auch die Ecken verschwinden."""
    b, h = bilder[0].size
    x, y = (np.clip((np.minimum(np.arange(n), n - 1 - np.arange(n)) + .5) / rand, 0, 1) for n in (b, h))
    m = np.outer(y, x)
    if rund:
        u, v = (np.abs(np.linspace(-1, 1, n)) for n in (b, h))
        m = np.clip((1 - np.add.outer(v ** 4, u ** 4)) / .35, 0, 1)
    maske = Image.fromarray((m * 255).astype('uint8'))
    grund = Image.new('RGB', (b, h), min(SEITE.values(), key=lambda f: abs(f[0] - bilder[0].getpixel((2, 2))[0])))
    return [Image.composite(q, grund, maske) for q in bilder]


def fertig(name, bilder, guete):
    sichern(name, [b.convert('RGBA') for b in bilder], FPS, guete, stand=0)


def beide(f):
    def lauf(browser):
        for modus in ('dunkel', 'hell'):
            f(browser, modus)
    return lauf


# ---------- Kopf: Aus der getippten Frage wird die Antwort, aus der Antwort der Name ----------
@beide
def kopf(browser, modus):
    B, H = 1000, 440
    a = Buehne(browser, modus, B, H, staub=.22 if modus == 'dunkel' else .12)
    frage = 'Wie sieht ein Löwe aus?'
    # Buchstabe für Buchstabe: je Bild ein Zeichen
    vor = "B.leeren(); B.mitte(500, 220); B.n = 0;"
    tipp = """const z = B.z, t = %s, b = z.breite(t, 62, 800), ziel = Math.max(0, Math.min(t.length, Math.floor((%%s) * 17)));
      while (B.n < ziel) { const c = t[B.n], P = []; if (c !== ' ') { z.text(P, c, -b / 2 + z.breite(t.slice(0, B.n + 1), 62, 800) - z.breite(c, 62, 800), -44, { px: 62, gew: 800 }); B.s.teil(P, { zug: .05, dauer: .3 }); } B.n++; }""" % json.dumps(frage)
    loewe = "await B.modell(await B.plan('loewe'), { x: 500, y: 205, b: 700, h: 390, yaw: .75, wiegen: 0, nur: ['vorlage'] });"
    titel = """await B.form('saturn', { x: 728, y: 220, b: 450, h: 360, wiegen: .12, boden: false });
      B.text(%s, 18, 104, { px: 96 }, { zug: .7, dauer: 1.2 }); B.text('Frag etwas. Die Antwort', 22, 232, { px: 27, gew: 400, farbe: WELTEN[B.modus2].leise }, { zug: .9, dauer: 1.2 }); B.text('zeichnet sich vor dir.', 22, 268, { px: 27, gew: 400, farbe: WELTEN[B.modus2].leise }, { zug: .9, dauer: 1.2 });""" % json.dumps(NAME)
    a.tu(f"B.modus2 = '{modus}'")
    T = dict(tippen=0, loewe=2.5, titel=7.0, ende=11.6)

    def je(t):
        if t < T['loewe']:
            return tipp % t
        if t < T['titel']:
            return f"B.s.drehX = {-1.5 * sanft(min(1, max(0, (t - T['loewe'] - .7) / 3.6)))}"
        return ''
    a.film(1, {0: titel}), a.tu('B.takt(5)')        # Vorlauf, damit schon der erste Durchgang aus dem Titel kommt
    o = a.film(T['ende'], {T['tippen']: vor, T['loewe']: loewe, T['titel']: titel}, je)
    a.zu()
    fertig(f'kopf-{modus}', ab(weich(o, 14), 9.7), 34)


# ---------- Galerie: zwölf Antworten, reihum dreht sich jede einmal ----------
# (Quelle, Frage, Drehung zu Beginn). 'e-…' und 'trex' sind Beispiele aus der App, der Rest liegt in tests/proben
GALERIE = [('loewe', 'Wie sieht ein Löwe aus?'), ('hai', 'Warum muss ein Weißer Hai immer schwimmen?'), ('e-burg', 'Wie war eine Ritterburg aufgebaut?'), ('saturn', 'Woraus bestehen die Ringe vom Saturn?'),
           ('e-tut', 'Wer war Tutanchamun?'), ('e-dna', 'Wie viel Information steckt in der DNA?'), ('e-angler', 'Wie leuchtet ein Anglerfisch?'), ('wikinger', 'Wie haben die Wikinger ihre Schiffe gebaut?'),
           ('e-giraffe', 'Warum hat die Giraffe so einen langen Hals?'), ('dreieck', 'Wie berechne ich die Höhe im gleichseitigen Dreieck?'), ('kolibri', 'Wie kann ein Kolibri in der Luft stehen?'), ('trex', 'Wie groß war ein T. rex neben einem Menschen?')]
KACHEL = (340, 300)
THEMEN = {'dreieck': 118}


def umbrechen(d, text, font, breite):
    zeilen, z = [], ''
    for w in text.split():
        if z and d.textlength(f'{z} {w}', font=font) > breite:
            zeilen.append(z)
            z = w
        else:
            z = f'{z} {w}'.strip()
    return zeilen + [z]


@beide
def galerie(browser, modus):
    n, teile = round(DREH * FPS), []
    a = Buehne(browser, modus, *KACHEL)
    for name, _ in GALERIE:
        if name in THEMEN:
            a.tu(f"B.thema('{name}', {{ x: 170, y: 150, mass: {THEMEN[name]} }}); B.s.wiegen = 0; B.takt(6)")
        else:
            zeilen = f"B.beispiel('{name}')" if name == 'trex' or name.startswith('e-') else f"await B.plan('{name}')"
            nur = "['vorlage', 'koerper']" if name == 'trex' else "['vorlage']"
            a.tu(f"await B.modell({zeilen}, {{ x: 170, y: 146, b: 272, h: 250, wiegen: 0, nur: {nur} }}); B.takt(5); B.s.lebZiel = 0; B.takt(3)")
        weg = lambda t: math.tau * sanft(t)
        teile.append(weich(a.film(DREH, je=lambda t: f'B.s.drehX = {weg(t / DREH)}; B.s.puls = 0; B.s.pulsAn = false'), 48))
    a.zu()
    for form, spalten, kb, zeile, px in (('', 4, 250, 84, 18.5), ('-handy', 2, 300, 108, 25)):
        kh = round(KACHEL[1] * kb / KACHEL[0])
        font = ImageFont.truetype(SCHRIFT[400], px)
        zeilen = math.ceil(len(GALERIE) / spalten)
        grund = Image.new('RGB', (spalten * kb, zeilen * (kh + zeile)), SEITE[modus])
        d, klein = ImageDraw.Draw(grund), [[b.resize((kb, kh), Image.LANCZOS) for b in t] for t in teile]
        orte = [((i % spalten) * kb, i // spalten * (kh + zeile)) for i in range(len(GALERIE))]
        for (name, frage), (x, y), k in zip(GALERIE, orte, klein):
            grund.paste(k[0], (x, y))
            for j, z in enumerate(umbrechen(d, frage, font, kb - 30)[:3]):
                d.text((x + kb / 2, y + kh + 4 + j * px * 1.2), z, font=font, fill=TINTE[modus], anchor='ma')
        schritt = round(n * .62)
        o = []
        for i in range(schritt * len(GALERIE)):
            b = grund.copy()
            for q, (ort, k) in enumerate(zip(orte, klein)):
                j = (i - q * schritt) % (schritt * len(GALERIE))
                if j < n:
                    b.paste(k[j], ort)
            o.append(b)
        fertig(f'galerie{form}-{modus}', o, 48)


# ---------- Nahaufnahme: hinein in die Maske, bis man einzelne Teilchen sieht ----------
@beide
def nah(browser, modus):
    a = Buehne(browser, modus, 900, 350, staub=0)
    a.tu("await B.form('tutanchamun', { x: 450, y: 175, b: 420, h: 330, yaw: -.25, wiegen: 0, boden: false }); B.takt(7)")
    a.tu('B.s.kino = null')      # aus der Nähe würde das Leuchten die Farben ausbleichen
    # rein, stehen bleiben, wieder raus
    weg = lambda t: sanft(min(1, max(0, (t - .8) / 2.8))) if t < 4.9 else 1 - sanft(min(1, (t - 4.9) / 2.2))
    def je(t):
        f = 17 ** weg(t)
        return f'B.lupe({f}, 436, 118, [450, 175])'
    o = a.film(7.2, je=je)
    a.zu()
    fertig(f'nah-{modus}', o, 30)


# ---------- Kapitelstreifen ----------
STREIFEN = (1000, 180)


@beide
def bauplan(browser, modus):
    """Eine Zeile Text wird ein Körper."""
    teile = []
    for i, (zeile, form) in enumerate((('{"form":"kugel"}', "form:'kugel',r:[.8,.8,.8],ton:'#e0a860',ton2:'#b9793f',baender:9"), ('{"form":"zahnrad"}', "form:'zahnrad',zaehne:14,loch:.3,r:[.85,.2],ton:'#8fa3b0'"), ('{"id":"hai"}', 'hai'), ('{"id":"loewe"}', 'loewe'))):
        a = Buehne(browser, modus, 250, STREIFEN[1])
        fertige = form in ('hai', 'loewe')
        teil = f"{{ vorlage: {{ id: '{form}' }} }}" if fertige else f"{{ koerper: {{ pos: [0, 0, 0], {form} }} }}"
        a.tu(f"B.k = [{{ kopf: {{ ki: true, art: 'modell', kipp: -.25, wiegen: 0, breit: 1, hoch: 1 }} }}, {teil}]; B.t = {json.dumps(zeile)}; B.leeren(); B.mitte(125, 78)")
        v = i * .35
        o = a.film(7.2, {v: "B.leeren(); B.mitte(125, 78); B.text(B.t, 125, 64, { px: 25, gew: 400, aus: 'mitte' }, { zug: .5, dauer: .6 });",
                         v + 1.6: "await B.modell(B.k, { x: 125, y: 78, b: 214, h: 138, wiegen: 0 }); B.text(B.t, 125, 148, { px: 18, gew: 400, aus: 'mitte', farbe: B.z.w.leise }, { zug: .4, dauer: .8 });",
                         5.9: 'B.leeren()'},
                   lambda t: f'B.s.drehX = {math.tau * .5 * max(0, t - v - 1.6) / 2.6 if not fertige else .9 * sanft(min(1, max(0, (t - v - 2.2) / 2.2)))}')
        a.zu()
        teile.append(weich(o, rund=True))
    o = []
    for vier in zip(*teile):
        b = Image.new('RGB', STREIFEN, SEITE[modus])
        for i, x in enumerate(vier):
            b.paste(x, (i * 250, 0))
        o.append(b)
    fertig(f'streifen-bauplan-{modus}', ab(o, 4.4), 44)


@beide
def mathe(browser, modus):
    """Eine Gleichung löst sich Schritt für Schritt."""
    a = Buehne(browser, modus, *STREIFEN)
    satz = lambda *t: """B.leeren(); B.mitte(500, 90); { const T = %s, z = B.z, w = T.map(([t]) => z.breite(t, 92, 800)); let x = -w.reduce((p, q) => p + q, 0) / 2;
      T.forEach(([t, c], i) => { const P = []; z.text(P, t, x, -62, { px: 92, gew: 800, farbe: c == null ? undefined : z.ton(c) }); B.s.teil(P, { zug: .25, dauer: 1 }); x += w[i]; }); }""" % json.dumps(t)
    o = a.film(8.4, {0: satz(['3', 1], ['x', 2], [' + 5 = 20', None]), 2.5: satz(['3', 1], ['x', 2], [' = 15', None]), 5: satz(['x', 2], [' = 5', 0]), 7.5: 'B.leeren()'})
    a.zu()
    fertig(f'streifen-mathe-{modus}', ab(weich(o), 1.7), 44)


SCHLUESSEL = """[{kopf:{ki:true,art:'modell',kipp:-.15,wiegen:0,breit:1,hoch:.4}},{koerper:{form:'reifen',achse:'z',pos:[-.62,0,0],r:[.24,.075],ton:'#d9a441'}},{koerper:{form:'zylinder',achse:'x',pos:[.2,0,0],r:[.06,.56,.06],ton:'#d9a441'}},
  {koerper:{form:'kasten',pos:[.66,.14,0],r:[.045,.12,.035],ton:'#d9a441'}},{koerper:{form:'kasten',pos:[.48,.11,0],r:[.045,.09,.035],ton:'#d9a441'}},{koerper:{form:'reifen',achse:'x',pos:[-.3,0,0],r:[.07,.035],ton:'#b98224'}}]"""
HANDY = """[{kopf:{ki:true,art:'modell',kipp:-.12,wiegen:0,breit:1,hoch:.5}},{koerper:{form:'kasten',pos:[0,0,0],r:[.95,.46,.05],ton:'#4a5666'}},{koerper:{form:'kasten',pos:[0,0,.055],r:[.89,.41,.006],ton:'#101a3c'}},
  {vorlage:{id:'loewe',pos:[.36,.02,.3],gross:.42}},{koerper:{form:'kasten',pos:[-.45,-.12,.07],r:[.3,.04,.012],ton:'#f4f1e8'}},{koerper:{form:'kasten',pos:[-.53,.03,.07],r:[.22,.04,.012],ton:'#f4f1e8'}},{koerper:{form:'kasten',pos:[-.59,.19,.07],r:[.16,.03,.012],ton:'#ff7d55'}}]"""


def verwandeln(name, text, px, modell, kamera, anfang):
    @beide
    def f(browser, modus):
        a = Buehne(browser, modus, *STREIFEN)
        o = a.film(7.4, {0: f"B.leeren(); B.mitte(500, 90); B.text({json.dumps(text)}, 500, {90 - px * .68}, {{ px: {px}, aus: 'mitte' }}, {{ zug: .5, dauer: .9 }})",
                         2.2: f"await B.modell({modell}, {{ x: 500, y: 86, b: 420, h: 168, yaw: {kamera[0]}, wiegen: 0 }})", 6.3: 'B.leeren()'},
                   lambda t: f'B.s.drehX = {kamera[1] * sanft(min(1, max(0, (t - 3.5) / 2.6)))};' + ('if (B.s.kino) B.s.kino.flug = 0' if 3.4 < t < 6.3 else ''))      # beim Drehen keine Lichtschweife
        a.zu()
        fertig(f'streifen-{name}-{modus}', ab(weich(o), anfang), 44)
    return f


def karte(browser):
    """Vorschaubild für geteilte Links, 1280 × 640."""
    a = Buehne(browser, 'dunkel', 1280, 640, staub=.2)
    a.tu(f"""await B.form('loewe', {{ x: 880, y: 320, b: 720, h: 480, yaw: -.2, wiegen: 0 }}); B.text({json.dumps(NAME)}, 72, 196, {{ px: 128 }});
      B.text('Frag etwas. Die Antwort', 78, 366, {{ px: 34, gew: 400, farbe: WELTEN.dunkel.leise }}); B.text('zeichnet sich vor dir.', 78, 410, {{ px: 34, gew: 400, farbe: WELTEN.dunkel.leise }}); B.takt(6)""")
    a.bild().save(AUS / 'vorschau.jpg', quality=90)
    a.zu()
    print('karte fertig')


TEILE = {'karte': karte, 'kopf': kopf, 'galerie': galerie, 'nah': nah, 'bauplan': bauplan, 'mathe': mathe,
         'schluessel': verwandeln('schluessel', '•' * 16, 70, SCHLUESSEL, (-.5, math.tau), 5.9), 'handy': verwandeln('handy', 'bash android/bauen.sh', 58, HANDY, (-.75, 1.4), 5.2)}

if __name__ == '__main__':
    werkstatt(TEILE, sys.argv[1:])
