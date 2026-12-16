"""Nimmt die Handybilder der README aus der echten App auf. Alles ohne Rahmen macht seite.py.

   python werkstatt/aufnehmen.py [reise] [aufbau] [rundgang] [gleichung] [bremsweg]

Die Uhr der Seite wird für jedes Bild von Hand weitergestellt. So ruckelt nichts, egal wie schnell der Rechner ist.
Braucht: Node, Chrome, Python mit playwright, pillow und numpy. Der Testserver startet von selbst und wird am Ende beendet.
"""
import io, json, math, pathlib, subprocess, sys, time, urllib.request
from PIL import Image, ImageDraw, ImageFont
from playwright.sync_api import sync_playwright
from webp import packen

ORT = pathlib.Path(__file__).resolve().parent.parent
AUS = ORT / 'docs/bilder'
PORT = 8871
ADRESSE = f'http://localhost:{PORT}/'
FPS, HANDY_FPS = 12, 10
BEGINN = time.time()
SEITE = {'dunkel': (13, 17, 23), 'hell': (255, 255, 255)}      # Hintergrund von GitHub


# ---------- Bilder ----------
def maske(b, h, r, x4=4):
    m = Image.new('L', (b * x4, h * x4), 0)
    ImageDraw.Draw(m).rounded_rectangle((0, 0, b * x4 - 1, h * x4 - 1), r * x4, fill=255)
    return m.resize((b, h), Image.LANCZOS)


def rahmen(bild, r):
    """Runde Ecken, außen durchsichtig, dazu ein feiner Rand, der auf hellem und dunklem Grund trägt."""
    b, h = bild.size
    o = bild.convert('RGBA')
    rand = Image.new('L', (b, h), 0)
    innen = maske(b - 2, h - 2, r - 1)
    rand.paste(255, (0, 0, b, h), maske(b, h, r))
    rand.paste(0, (1, 1), innen)
    o.paste((128, 136, 148, 255), (0, 0), rand.point(lambda v: v // 2))
    o.putalpha(maske(b, h, r))
    return o


def sichern(name, bilder, fps, guete, stand=-1):
    AUS.mkdir(parents=True, exist_ok=True)
    ziel = AUS / f'{name}.webp'
    ziel.write_bytes(packen(bilder, round(1000 / fps), guete))
    bilder[stand].save(AUS / f'{name}-still.webp', quality=80, method=6)
    print(f'{name}: {len(bilder)} Bilder, {time.time() - BEGINN:.0f} s, {ziel.stat().st_size / 1e6:.2f} MB', flush=True)


# ---------- App ----------
class App:
    def __init__(self, browser, breite=390, hoehe=844, schaerfe=2):
        self.k = browser.new_context(viewport={'width': breite, 'height': hoehe}, device_scale_factor=schaerfe, is_mobile=breite < 600, has_touch=True)
        self.s = self.k.new_page()
        self.s.on('pageerror', lambda e: print('FEHLER', e))
        self.s.on('console', lambda m: print('KONSOLE', m.text[:300]) if m.type == 'error' else None)
        self.s.add_init_script('window.TAKT_MAX = 1.5')      # schaltet die Sparstufen für langsame Handys ab
        self.s.clock.install()

    def auf(self, zusatz='', stil=''):
        self.s.goto(ADRESSE + '?zugang&bewegt&thema=sonne' + zusatz)     # thema= schaltet das Blättern von allein ab
        self.s.wait_for_function('window.APP && APP.s.W > 0')
        if stil:
            self.s.add_style_tag(content=stil)
        self.s.wait_for_timeout(500)
        self.s.clock.pause_at(self.tu('Date.now()') + 1000)     # ab jetzt vergeht Zeit nur noch über run_for

    def tu(self, js):
        return self.s.evaluate(js)

    def lauf(self, sek):
        for _ in range(round(sek * 20)):
            self.s.clock.run_for(50)
        self.s.wait_for_timeout(60)

    def bild(self, breite=None):
        o = Image.open(io.BytesIO(self.s.screenshot())).convert('RGB')
        return o.resize((breite, round(o.height * breite / o.width)), Image.LANCZOS) if breite else o

    def film(self, sek, breite, fps=HANDY_FPS, vorher=None, nachlauf=None, danach=None):
        """Nimmt sek Sekunden auf. Mit nachlauf endet der Film so viele Sekunden, nachdem die Antwort fertig gezeichnet ist.
        danach(app, Sekunden seit fertig) bedient die App in dieser Zeit."""
        o, rest, ende, fertig = [], 0.0, round(sek * fps), None
        for i in range(ende):
            if nachlauf and i < ende and self.tu("document.body.dataset.zustand === 'antwort' && !document.querySelector('.reihe').style.visibility && APP.s.zeit > APP.s.fertigUm"):
                ende, nachlauf, fertig = i + round(nachlauf * fps), None, i
            if i >= ende:
                break
            if vorher:
                vorher(i / fps)
            if danach and fertig is not None:
                danach(self, (i - fertig) / fps)
            o.append(self.bild(breite))
            rest += 1000 / fps
            schritt = int(rest)
            rest -= schritt
            self.s.clock.run_for(schritt)
        return o

    def zu(self):
        self.k.close()


# ---------- Handybilder ----------
BREITE = 312


def handy(browser, name, sek, start=None, vorlauf=0.0, tippen=None, danach=(2.5, None)):
    a = App(browser)
    a.auf()
    a.lauf(1)
    if start:
        a.tu(start)
    a.lauf(vorlauf)
    B = a.film(sek, BREITE, vorher=eintippen(a, tippen) if tippen else None, nachlauf=danach[0], danach=danach[1])
    a.zu()
    sichern(name, [rahmen(b, 24) for b in B], HANDY_FPS, 40)


def eintippen(a, text):
    """Tippt die Frage sichtbar in die App und schickt sie ab."""
    stand = {'n': 0, 'ab': False}

    def schritt(t):
        n = min(len(text), int(t * 12))
        if n > stand['n']:
            a.tu(f"document.querySelector('#feld').value = {json.dumps(text[:n])}; 1")
            stand['n'] = n
        if t > len(text) / 12 + .4 and not stand['ab']:
            stand['ab'] = True
            a.tu("document.querySelector('#eingabe').requestSubmit()")
    return schritt


# Eine gespeicherte Antwort von Claude Zeile für Zeile einlaufen lassen, wie sonst über das Netz
STROM = """async ([datei, frage, denken, takt]) => {
  const zeilen = (await (await fetch('/__proben/' + datei + '.jsonl')).text()).split('\\n').filter((z) => z.trim()); window.__n = 0;
  KI.attrappe = (koerper, rein) => {
    if (!JSON.stringify(koerper.messages).includes('<frage>')) { setTimeout(() => rein({ type: 'fehler', status: 400, error: {} }), 10); return; }     // Vorschau und zweiter Blick bleiben unbeantwortet
    const naechste = () => {
    if (__n < zeilen.length) { rein({ type: 'content_block_delta', delta: { type: 'text_delta', text: zeilen[__n++] + '\\n' } }); setTimeout(naechste, takt); }
    else { rein({ type: 'message_delta', delta: { stop_reason: 'end_turn' }, usage: {} }); rein({ type: 'message_stop' }); } }; setTimeout(naechste, denken); };
  void APP.fragen({ id: 'k:film', frage, worte: [], strom: true, vorher: [] }, { merken: false }); }"""


def ziehen(a, t):
    """Schiebt den ersten Regler weich nach rechts und wieder zurück."""
    u = max(0, min(1, (t - .6) / 5))
    a.tu(f"""(() => {{ const e = document.querySelector('#regler input'); if (!e) return; const von = +e.min, bis = +e.max; window.__start ??= +e.value;
      e.value = __start + (bis - __start) * {(1 - math.cos(math.tau * u)) / 2}; e.dispatchEvent(new Event('input', {{ bubbles: true }})); }})()""")


def umbrechen(zeile, breit, hoechstens):
    """Bricht eine lange Bauplanzeile hart um, der Rest wird mit … abgeschnitten."""
    L = [zeile[i:i + breit] for i in range(0, len(zeile), breit)]
    return L if len(L) <= hoechstens else L[:hoechstens - 1] + [L[hoechstens - 1][:-1] + '…']


def aufbau(browser):
    """Links die Zeilen, die Claude schreibt, rechts das, was die App im selben Moment daraus zeichnet."""
    datei, frage, b, h = 'hai', 'Warum muss ein Weißer Hai\nimmer schwimmen?', 840, 675
    zeilen = [z for z in (ORT / f'tests/proben/{datei}.jsonl').read_text('utf8').split('\n') if z.strip()]
    a = App(browser)
    a.auf()
    a.lauf(1)
    a.tu(f'({STROM})({json.dumps([datei, frage.replace(chr(10), ' '), 1400, 900])})')
    a.s.wait_for_timeout(200)
    stand = []
    B = a.film(16, BREITE, vorher=lambda t: stand.append(a.tu('window.__n')), nachlauf=2.5)
    a.zu()
    handys = [rahmen(x, 24) for x in B]
    fett = ImageFont.truetype(str(ORT / 'app/fonts/overpass-latin-800-normal.woff2'), 28)
    mono = ImageFont.truetype('consola.ttf', 17)
    farben = {'dunkel': ('#f0f3f6', '#8b949e', '#ffb454'), 'hell': ('#1f2328', '#6a737d', '#b3400e')}
    for name, (tinte, leise, frisch) in farben.items():
        o = []
        for handy_, n in zip(handys, stand):
            x = Image.new('RGBA', (b, h), SEITE[name] + (255,))
            x.alpha_composite(handy_, (b - BREITE, (h - handy_.height) // 2))
            d = ImageDraw.Draw(x)
            d.text((0, 22), frage, font=fett, fill=tinte)
            alle = [(q, j == n - 1 and n < len(zeilen)) for j, z in enumerate(zeilen[:n]) for q in umbrechen(z, 47, 3) + ['']]
            for i, (z, neu) in enumerate(alle[-22:]):
                d.text((0, 112 + i * 25), z, font=mono, fill=frisch if neu else leise)
            o.append(x)
        sichern(f'aufbau-{name}', o, HANDY_FPS, 42)


def reise(browser):
    """Links die Ebenen mit ihrer Größe, rechts der Flug vom Weltall bis in den Atomkern."""
    b, h, stand, weg = 840, 675, 0.9, 0.75
    a = App(browser)
    a.auf()
    a.lauf(1)
    stufen = a.tu("APP.finde('reise').plan[0][1].kopf.stufen.map((s) => s.name)")
    werte = ['93 Milliarden Lichtjahre', '100.000 Lichtjahre', '9 Milliarden km', '12.742 km', '330 m', '1,7 m', '24 mm', '0,02 mm', '2 Millionstel mm', '0,15 Millionstel mm', '5 Billionstel mm']
    assert len(stufen) == len(werte), stufen
    a.tu("void APP.fragen(APP.finde('reise'), { merken: false, sofort: true })")
    a.lauf(4)
    a.tu("document.querySelector('#regler input').dispatchEvent(new Event('pointerdown'))")
    orte = []

    def fahren(t):
        u = t / (stand + weg)
        i, rest = int(u), max(0, (u - int(u)) * (stand + weg) - stand) / weg
        ort = min(len(stufen) - 1, i + rest * rest * (3 - 2 * rest))
        orte.append(a.tu('APP.z.reise.k'))
        a.tu(f"(() => {{ const e = document.querySelector('#regler input'); e.value = {ort}; e.oninput(); }})()")
    B = a.film((len(stufen) - 1) * (stand + weg) + 2.2, BREITE, vorher=fahren)
    a.zu()
    handys = [rahmen(x, 24) for x in B]
    gross, klein = (ImageFont.truetype(str(ORT / f'app/fonts/overpass-latin-{g}-normal.woff2'), px) for g, px in ((800, 27), (400, 17)))
    for name, (tinte, leise, frisch) in {'dunkel': ('#f0f3f6', '#6e7681', '#ffb454'), 'hell': ('#1f2328', '#8c959f', '#b3400e')}.items():
        o = []
        for handy_, ort in zip(handys, orte):
            x = Image.new('RGBA', (b, h), SEITE[name] + (255,))
            x.alpha_composite(handy_, (b - BREITE, (h - handy_.height) // 2))
            d = ImageDraw.Draw(x)
            for i, (s, w) in enumerate(zip(stufen, werte)):
                hier = ort == i
                d.text((0, 14 + i * 59), s, font=gross, fill=frisch if hier else leise)
                d.text((1, 44 + i * 59), w, font=klein, fill=tinte if hier else leise)
            o.append(x)
        sichern(f'reise-{name}', o, HANDY_FPS, 36, stand=orte.index(3) + 8)


def rundgang(browser):
    """Die Kamera fliegt von Teil zu Teil und erzählt."""
    a = App(browser)
    a.auf()
    a.tu("KI.profil.stimme = false; window.Huelle.leise = () => true; 1")
    a.tu("void APP.fragen(APP.finde('e-burg'), { merken: false, sofort: true })")
    a.lauf(5)
    a.tu("document.querySelector('#rundgang').click()")
    B = a.film(13, BREITE)
    a.zu()
    sichern('rundgang', [rahmen(b, 24) for b in B], HANDY_FPS, 40, stand=len(B) // 3)


TEILE = {
    'reise': reise,
    'rundgang': rundgang,
    'aufbau': aufbau,
    'gleichung': lambda b: handy(b, 'gleichung', 32, tippen='3x + 5 = 20', danach=(24, None)),
    'bremsweg': lambda b: handy(b, 'bremsweg', 20, "void APP.fragen(APP.finde('bremsweg'), { merken: false })", 1.4, danach=(6.5, ziehen)),
}

def werkstatt(teile, was):
    """Startet Testserver und Chrome, nimmt die gewünschten Teile auf und räumt beides wieder weg."""
    server = subprocess.Popen(['node', str(ORT / 'tests/testserver.mjs'), str(PORT)], stdout=subprocess.DEVNULL)
    try:
        for _ in range(50):
            try:
                urllib.request.urlopen(ADRESSE, timeout=1).close()
                break
            except OSError:
                time.sleep(.1)
        with sync_playwright() as p:
            chrome = p.chromium.launch(channel='chrome', headless=True, args=['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'])
            for w in was or teile:
                teile[w](chrome)
            chrome.close()
    finally:
        server.terminate()


if __name__ == '__main__':
    werkstatt(TEILE, sys.argv[1:])
