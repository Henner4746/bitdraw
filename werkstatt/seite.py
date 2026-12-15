"""Die Bilder der README, die ohne Rahmen direkt auf der Seite schweben: Kopf, Galerie, Nahaufnahme und Kapitelstreifen.

   python werkstatt/seite.py [kopf] [galerie] [nah] [bauplan] [mathe] [schluessel] [handy]

Motor und Baupläne sind die der App. Nur die Anordnung, der Hintergrund und die Kamera gibt es allein hier.
"""
import io, json, math, sys
from PIL import Image, ImageDraw, ImageFont
from aufnehmen import ORT, AUS, ADRESSE, SEITE, sichern, werkstatt

NAME = 'Pixel-Antwort'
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
    loewe = "B.modell(await B.plan('loewe'), { x: 500, y: 205, b: 620, h: 380, yaw: .45, wiegen: 0 });"
    titel = """B.thema('sonne', { x: 735, y: 220, mass: 158 }); B.s.wiegen = .06;
      B.text(%s, 20, 138, { px: 62 }, { zug: .7, dauer: 1.2 }); B.text('Frag etwas. Die Antwort', 22, 226, { px: 27, gew: 400, farbe: WELTEN[B.modus2].leise }, { zug: .9, dauer: 1.2 }); B.text('zeichnet sich vor dir.', 22, 260, { px: 27, gew: 400, farbe: WELTEN[B.modus2].leise }, { zug: .9, dauer: 1.2 });""" % json.dumps(NAME)
    a.tu(f"B.modus2 = '{modus}'")
    T = dict(tippen=0, loewe=2.5, titel=7.0, ende=11.6)

    def je(t):
        if t < T['loewe']:
            return tipp % t
        if t < T['titel']:
            return f"B.s.drehX = {-1.3 * sanft(min(1, max(0, (t - T['loewe'] - .7) / 3.6)))}"
        return ''
    a.film(1, {0: titel}), a.tu('B.takt(5)')        # Vorlauf, damit schon der erste Durchgang aus dem Titel kommt
    o = a.film(T['ende'], {T['tippen']: vor, T['loewe']: loewe, T['titel']: titel}, je)
    a.zu()
    fertig(f'kopf-{modus}', ab(o, 9.7), 38)


# ---------- Galerie: zwölf Antworten, reihum dreht sich jede einmal ----------
GALERIE = [('loewe', 'Wie sieht ein Löwe aus?'), ('herz', 'Wie funktioniert das Herz?'), ('hai', 'Wie sieht ein Hai aus?'), ('sonne', 'Wie ist das Sonnensystem aufgebaut?'),
           ('rakete', 'Wie kommt eine Rakete ins All?'), ('dreieck', 'Wie berechne ich die Höhe im gleichseitigen Dreieck?'), ('katze', 'Warum schnurren Katzen?'), ('linsensuppe', 'Hast du ein einfaches Rezept für Linsensuppe?'),
           ('welt', 'Wie ist die Weltbevölkerung gewachsen?'), ('spinne', 'Wie baut eine Spinne ihr Netz?'), ('elefant', 'Zeig mir einen Elefanten'), ('windrad', 'Wie sieht ein Windrad innen aus?')]
KACHEL = (340, 300)
THEMEN = {'herz': 138, 'sonne': 110, 'dreieck': 118, 'welt': 142}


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
            a.tu(f"B.modell(await B.plan('{name}'), {{ x: 170, y: 146, b: 272, h: 250, yaw: -.45, wiegen: 0 }}); B.takt(5)")
        weg = (lambda t: .3 * math.sin(math.tau * t)) if name in ('sonne', 'welt') else (lambda t: math.tau * sanft(t))      # Saturn und Menge sind nur von vorn gebaut
        teile.append(a.film(DREH, je=lambda t: f'B.s.drehX = {weg(t / DREH)}; B.s.puls = 0; B.s.pulsAn = false'))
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
        fertig(f'galerie{form}-{modus}', o, 38)


# ---------- Nahaufnahme: hinein in den Ring, bis man einzelne Teilchen sieht ----------
@beide
def nah(browser, modus):
    a = Buehne(browser, modus, 900, 350, staub=0)
    a.tu("B.thema('sonne', { x: 450, y: 175, mass: 134 }); B.s.wiegen = 0; B.takt(7)")
    # rein, stehen bleiben, wieder raus
    weg = lambda t: sanft(min(1, max(0, (t - .8) / 2.8))) if t < 4.9 else 1 - sanft(min(1, (t - 4.9) / 2.2))
    def je(t):
        f = 26 ** weg(t)
        return f'B.lupe({f}, 490, 250, [450, 175])'
    o = a.film(7.2, je=je)
    a.zu()
    fertig(f'nah-{modus}', o, 30)


# ---------- Kapitelstreifen ----------
STREIFEN = (1000, 180)


@beide
def bauplan(browser, modus):
    """Eine Zeile Text wird ein Körper."""
    teile = []
    for i, (form, extra) in enumerate((('kugel', "r:[.8,.8,.8],ton:'#e0a860',ton2:'#b9793f',baender:9"), ('kegel', "r:[.75,.8,.75],ton:'#df5a3c'"), ('reifen', "achse:'z',r:[.62,.24],ton:'#4f8fe0'"), ('figur', None))):
        a = Buehne(browser, modus, 250, STREIFEN[1])
        k = "(await B.plan('loewe')).filter((q) => !q.satz)" if extra is None else f"[{{ kopf: {{ ki: true, art: 'modell', kipp: -.25, wiegen: 0, breit: 1, hoch: 1 }} }}, {{ koerper: {{ form: '{form}', pos: [0, 0, 0], {extra} }} }}]"
        a.tu(f"B.dreh = {.4 if extra is None else -.5}; B.k = {k}; B.t = '{{\"form\":\"{form}\"}}'; B.leeren(); B.mitte(125, 78)")
        v = i * .35
        o = a.film(7.2, {v: "B.leeren(); B.mitte(125, 78); B.text(B.t, 125, 64, { px: 25, gew: 400, aus: 'mitte' }, { zug: .5, dauer: .6 });",
                         v + 1.6: "B.modell(B.k, { x: 125, y: 78, b: 220, h: 142, yaw: B.dreh, wiegen: 0 }); B.text(B.t, 125, 152, { px: 19, gew: 400, aus: 'mitte', farbe: B.z.w.leise }, { zug: .4, dauer: .8 });",
                         5.9: 'B.leeren()'},
                   lambda t: f'B.s.drehX = {math.tau * .5 * max(0, t - v - 1.6) / 2.6 if form != "figur" else -1.2 * sanft(min(1, max(0, (t - v - 2.2) / 2.2)))}')
        a.zu()
        teile.append(o)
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
    fertig(f'streifen-mathe-{modus}', ab(o, 1.7), 44)


SCHLUESSEL = """[{kopf:{ki:true,art:'modell',kipp:-.15,wiegen:0,breit:1,hoch:.4}},{koerper:{form:'reifen',achse:'z',pos:[-.62,0,0],r:[.24,.075],ton:'#d9a441'}},{koerper:{form:'zylinder',achse:'x',pos:[.2,0,0],r:[.06,.56,.06],ton:'#d9a441'}},
  {koerper:{form:'kasten',pos:[.66,.14,0],r:[.045,.12,.035],ton:'#d9a441'}},{koerper:{form:'kasten',pos:[.48,.11,0],r:[.045,.09,.035],ton:'#d9a441'}},{koerper:{form:'reifen',achse:'x',pos:[-.3,0,0],r:[.07,.035],ton:'#b98224'}}]"""
HANDY = """[{kopf:{ki:true,art:'modell',kipp:-.12,wiegen:0,breit:1,hoch:.5}},{koerper:{form:'kasten',pos:[0,0,0],r:[.95,.46,.05],ton:'#4a5666'}},{koerper:{form:'kasten',pos:[0,0,.055],r:[.89,.41,.006],ton:'#101a3c'}},
  {koerper:{form:'kugel',pos:[.38,0,.24],r:[.2,.2,.2],ton:'#e8b878',ton2:'#b9834a',baender:9}},{koerper:{form:'ring',pos:[.38,0,.24],r:[.27,.37],kipp:.3,ton:'#c9a56a'}},{koerper:{form:'kasten',pos:[-.45,-.12,.07],r:[.3,.04,.012],ton:'#f4f1e8'}},{koerper:{form:'kasten',pos:[-.53,.03,.07],r:[.22,.04,.012],ton:'#f4f1e8'}},{koerper:{form:'kasten',pos:[-.59,.19,.07],r:[.16,.03,.012],ton:'#ff7d55'}}]"""


def verwandeln(name, text, px, modell, kamera, anfang):
    @beide
    def f(browser, modus):
        a = Buehne(browser, modus, *STREIFEN)
        o = a.film(7.4, {0: f"B.leeren(); B.mitte(500, 90); B.text({json.dumps(text)}, 500, {90 - px * .68}, {{ px: {px}, aus: 'mitte' }}, {{ zug: .5, dauer: .9 }})",
                         2.2: f"B.modell({modell}, {{ x: 500, y: 86, b: 420, h: 168, yaw: {kamera[0]}, wiegen: 0 }})", 6.3: 'B.leeren()'},
                   lambda t: f'B.s.drehX = {kamera[1] * sanft(min(1, max(0, (t - 2.8) / 3.2)))}')
        a.zu()
        fertig(f'streifen-{name}-{modus}', ab(o, anfang), 44)
    return f


TEILE = {'kopf': kopf, 'galerie': galerie, 'nah': nah, 'bauplan': bauplan, 'mathe': mathe,
         'schluessel': verwandeln('schluessel', '•' * 16, 70, SCHLUESSEL, (-.5, math.tau), 5.9), 'handy': verwandeln('handy', 'bash android/bauen.sh', 58, HANDY, (-.75, 1.4), 5.2)}

if __name__ == '__main__':
    werkstatt(TEILE, sys.argv[1:])
