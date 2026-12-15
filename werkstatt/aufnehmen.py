"""Nimmt die Bilder der README aus der echten App auf.

   python werkstatt/aufnehmen.py [kopf] [aufbau] [tempo] [gleichung] [dreieck] [fotos] [karte]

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


def schleife(bilder, n):
    """Blendet das Ende in den Anfang über, damit die Wiederholung nicht springt."""
    for i in range(n):
        bilder[-n + i] = Image.blend(bilder[-n + i], bilder[0], (i + 1) / (n + 1))
    return bilder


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

    def film(self, sek, breite, fps=HANDY_FPS, vorher=None, nachlauf=None):
        """Nimmt sek Sekunden auf. Mit nachlauf endet der Film so viele Sekunden, nachdem die Antwort fertig gezeichnet ist."""
        o, rest, ende = [], 0.0, round(sek * fps)
        for i in range(ende):
            if nachlauf and i < ende and self.tu("document.body.dataset.zustand === 'antwort' && !document.querySelector('.reihe').style.visibility && APP.s.zeit > APP.s.fertigUm"):
                ende, nachlauf = i + round(nachlauf * fps), None
            if i >= ende:
                break
            if vorher:
                vorher(i / fps)
            o.append(self.bild(breite))
            rest += 1000 / fps
            schritt = int(rest)
            rest -= schritt
            self.s.clock.run_for(schritt)
        return o

    def zu(self):
        self.k.close()


# ---------- Kopfbild: die Startseite im Querformat ----------
BREIT = '''
  #schwarm{opacity:1!important}                    /* die App blendet flache Fenster sonst ab */
  #rahmen{max-width:none!important} header,#eingabe,#blaettern,#ohne{display:none!important}
  main{justify-content:center!important;padding:0 0 0 64px!important} #start{width:500px}
  h1{font-size:50px!important;line-height:1.06!important;min-height:0!important;max-width:10em!important;text-wrap:balance}
  #vorschlag{width:auto!important;min-width:0;margin-top:30px!important;padding:14px 22px!important;font-size:20px!important;gap:22px!important}
'''
ZEIGE = '''(id) => { const i = [...ANTWORTEN.filter((a) => !a.folge)].findIndex((a) => a.id === id); APP.zeige(i);
  const s = APP.s, z = APP.z, b = ANTWORTEN.find((a) => a.id === id).bild;
  z.leeren(); s.mitte = [s.W * .73, s.H * .5]; z.mass = s.H * (%s)[id];
  if (b.malen) b.malen(z); else b.koerper.forEach((k) => z.koerper({ ...k, name: undefined }));
  if (b.kipp) s.kipp = b.kipp; if (b.wiegen) s.wiegen = b.wiegen; s.pulsAn = !!b.puls; }'''


def kopf(browser):
    DAUER = 8
    a = App(browser, 1200, 480, 2)
    a.auf(stil=BREIT)
    zeige = ZEIGE % json.dumps({'sonne': .4, 'herz': .46, 'welt': .5, 'dreieck': .42, 'wlan': .5})
    for name, folge in (('dunkel', ['sonne', 'herz']), ('hell', ['welt', 'sonne'])):
        a.tu(f'({zeige})("{folge[0]}")')
        a.lauf(5)
        # Das Motiv wiegt mit sin(0,35 t). So gewartet, steht es am Ende der Schleife wieder wie am Anfang.
        a.lauf((math.pi / 2 - .35 * (a.tu('APP.s.zeit') + DAUER / 2)) % math.pi / .35)
        wechsel = {1.6: folge[1], 4.9: folge[0]}

        def vorher(t):
            for wann in [w for w in wechsel if t >= w]:
                a.tu(f'({zeige})("{wechsel.pop(wann)}")')
        B = a.film(DAUER, 1000, FPS, vorher=vorher)
        sichern(f'kopf-{name}', [rahmen(b, 20) for b in schleife(B, 4)], FPS, 43, stand=0)
    a.zu()


# ---------- Handybilder ----------
BREITE = 312


def handy(browser, name, sek, start=None, vorlauf=0.0, tippen=None):
    a = App(browser)
    a.auf()
    a.lauf(1)
    if start:
        a.tu(start)
    a.lauf(vorlauf)
    B = a.film(sek, BREITE, vorher=eintippen(a, tippen) if tippen else None, nachlauf=2.5)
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
  KI.attrappe = (koerper, rein) => { const naechste = () => {
    if (__n < zeilen.length) { rein({ type: 'content_block_delta', delta: { type: 'text_delta', text: zeilen[__n++] + '\\n' } }); setTimeout(naechste, takt); }
    else { rein({ type: 'message_delta', delta: { stop_reason: 'end_turn' }, usage: {} }); rein({ type: 'message_stop' }); } }; setTimeout(naechste, denken); };
  void APP.fragen({ id: 'k:film', frage, worte: [], strom: true, vorher: [] }, { merken: false }); }"""


def aufbau(browser):
    """Links die Zeilen, die Claude schreibt, rechts das, was die App im selben Moment daraus zeichnet."""
    datei, frage, b, h = 'elefant', 'zeig mir einen elefant', 840, 675
    zeilen = [z for z in (ORT / f'tests/proben/{datei}.jsonl').read_text('utf8').split('\n') if z.strip()]
    a = App(browser)
    a.auf()
    a.lauf(1)
    a.tu(f'({STROM})({json.dumps([datei, frage, 1400, 420])})')
    a.s.wait_for_timeout(200)
    stand = []
    B = a.film(16, BREITE, vorher=lambda t: stand.append(a.tu('window.__n')), nachlauf=2.5)
    a.zu()
    handys = [rahmen(x, 24) for x in B]
    fett = ImageFont.truetype(str(ORT / 'app/fonts/overpass-latin-800-normal.woff2'), 30)
    mono = ImageFont.truetype('consola.ttf', 17)
    farben = {'dunkel': ('#f0f3f6', '#8b949e', '#ffb454'), 'hell': ('#1f2328', '#6a737d', '#b3400e')}
    for name, (tinte, leise, frisch) in farben.items():
        o = []
        for handy_, n in zip(handys, stand):
            x = Image.new('RGBA', (b, h), SEITE[name] + (255,))
            x.alpha_composite(handy_, (b - BREITE, (h - handy_.height) // 2))
            d = ImageDraw.Draw(x)
            d.text((0, 22), frage, font=fett, fill=tinte)
            for i, z in enumerate(zeilen[max(0, n - 16):n]):
                neu = i == min(n, 16) - 1 and n < len(zeilen)
                z = z if len(z) <= 49 else z[:48] + '…'
                d.text((0, 92 + i * 34), z, font=mono, fill=frisch if neu else leise)
            o.append(x)
        sichern(f'aufbau-{name}', o, HANDY_FPS, 42)


def fotos(browser):
    """Fertige Antworten als stehende Bilder."""
    a = App(browser)
    a.auf()
    for name, js in (('planeten', "void APP.fragen(APP.finde('groesse'), { merken: false, sofort: true })"),
                     ('menschen', "void APP.fragen(APP.finde('welt'), { merken: false, sofort: true })"),
                     ('herz', "void APP.fragen(APP.finde('herz'), { merken: false, sofort: true })"),
                     ('hai', "void probe('hai')"), ('rakete', "void probe('rakete')")):
        a.tu(js)
        a.s.wait_for_timeout(300)
        a.lauf(14)
        rahmen(a.bild(520), 38).save(AUS / f'{name}.webp', quality=80, method=6)
    a.zu()


def karte(browser):
    """Vorschaubild für geteilte Links, 1280 × 640."""
    a = App(browser, 1280, 640, 2)
    a.auf(stil=BREIT + 'main{padding-left:80px!important} #start{width:560px} h1{font-size:60px!important} #vorschlag{display:none!important}')
    a.tu(f"({ZEIGE % json.dumps({'sonne': .34})})('sonne')")
    a.tu("""(() => { const p = document.createElement('p'); p.textContent = 'Pixel-Antwort'; p.style.cssText = 'font-size:26px;margin-top:26px;color:var(--leise)'; document.querySelector('#start').append(p); })()""")
    a.lauf(8)
    a.bild(1280).save(AUS / 'vorschau.jpg', quality=88)
    a.zu()


TEILE = {
    'karte': karte,
    'kopf': kopf,
    'aufbau': aufbau,
    'tempo': lambda b: handy(b, 'tempo', 14, f"({STROM})({json.dumps(['tempo', 'Welche Tiere sind am schnellsten?', 600, 420])})", .8),
    'gleichung': lambda b: handy(b, 'gleichung', 20, tippen='3x + 5 = 20'),
    'dreieck': lambda b: handy(b, 'dreieck', 24, "void APP.fragen(APP.finde('dreieck'), { merken: false })", 1.4),
    'fotos': fotos,
}

if __name__ == '__main__':
    was = sys.argv[1:] or list(TEILE)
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
            for w in was:
                TEILE[w](chrome)
            chrome.close()
    finally:
        server.terminate()
