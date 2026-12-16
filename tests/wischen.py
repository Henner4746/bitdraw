"""Startseite: Ziehen auf dem Bild dreht, Wischen über den Text blättert, Tippen fragt.
   Erst node tests/testserver.mjs starten, dann python tests/wischen.py [kontaktbogen.png]"""
import sys, io
from playwright.sync_api import sync_playwright
from PIL import Image
gut = True
def pruef(ok, was):
    global gut; gut &= bool(ok); print('ok  ' if ok else 'FEHLER', was)
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', headless=True, args=['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist']); s = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, has_touch=True, is_mobile=True).new_page()
    s.on('pageerror', lambda e: pruef(False, str(e))); s.goto('http://wisch.localhost:8823/?zugang&reihe'); s.wait_for_function('window.APP && APP.s.W > 0'); s.wait_for_timeout(2500); c = s.context.new_cdp_session(s)
    def wisch(x0, y0, x1, y1):
        c.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': x0, 'y': y0}]})
        for i in range(1, 11): c.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': x0 + (x1 - x0) * i / 10, 'y': y0 + (y1 - y0) * i / 10}]}); s.wait_for_timeout(16)
        c.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []}); s.wait_for_timeout(300)
    seite = lambda: s.evaluate("parseInt(document.querySelector('#punkte').textContent)-1"); dreh = lambda: s.evaluate('[APP.s.drehX,APP.s.drehY]'); B = []
    for i in range(7):
        s.evaluate(f'APP.zeige({i})'); s.wait_for_timeout(2600); B.append(s.screenshot()); wisch(300, 260, 120, 300); d = dreh(); pruef(seite() == i and (-.8 < d[0] < -.12 if i in (4, 6) else d[0] < -.8), f'Bild {i + 1}: Ziehen dreht ({d[0]:.2f}) und bleibt auf der Seite'); wisch(120, 260, 260, 260); pruef(seite() == i and dreh()[0] > d[0], f'Bild {i + 1}: auch zurück'); B.append(s.screenshot())
    s.wait_for_timeout(9500); pruef(seite() == 6, 'Nach dem Drehen blättert nichts von allein weiter')
    y = s.evaluate("(()=>{const r=document.querySelector('h1').getBoundingClientRect();return r.top+r.height/2})()"); vor = seite(); n = s.evaluate("parseInt(document.querySelector('#punkte').textContent.split('von')[1])"); wisch(300, y, 100, y); pruef(seite() == (vor + 1) % n, 'Wischen über die Überschrift blättert')
    vor = seite(); s.click('#rechts'); s.wait_for_timeout(200); pruef(seite() == (vor + 1) % n, 'Pfeil blättert'); s.wait_for_timeout(600); s.touchscreen.tap(195, 300); s.wait_for_timeout(500); pruef(s.evaluate("document.body.dataset.zustand") != 'start', 'Tippen aufs Bild fragt')
    b.close()
if len(sys.argv) > 1:
    o = Image.new('RGB', (12 * 206, 438), '#888'); [o.paste(Image.open(io.BytesIO(x)).convert('RGB').resize((200, 433)), (i * 206, 0)) for i, x in enumerate(B)]; o.save(sys.argv[1])
sys.exit(0 if gut else 1)
