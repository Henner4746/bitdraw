# Ein Thema gestalten

Die App beantwortet Fragen mit Zeichnungen, die live aus Teilchen entstehen. Zielgerät ist ein Android-Handy im Hochformat (390×844, auch 360×640 muss gehen). **Das Aussehen hat Vorrang.** Maßstab: Jemand soll fragen „Wie wurde das gemacht?“.

## Ansehen
- `node tests/testserver.mjs`, dann im Browser `http://localhost:8823/?zugang&thema=<id>` für das Startmotiv und `?zugang&antwort=<id>` für die Antwort. Mit `&sofort` ist alles gleich fertig.
- Neue Dateien in `app/index.html` neben den anderen Themen eintragen.
- Am besten in 390×844 ansehen, zum Schluss auch in 360×640.

## Aufbau einer Themendatei
`window.ANTWORTEN.push({...})` mit:
- `id`, `welt`, `frage`, `zeile` (Überschrift auf der Startseite), `worte` (Suchwörter), `weiter` (id der Folgefrage), `folge: true` (nicht auf der Startseite), `hinweis` (Bedienhinweis unter der Grafik)
- `bild`: Motiv der Startseite, `{ koerper: [...], kipp, wiegen, hoch, breit, puls }` oder `{ malen: (z) => {...} }`
- `plan`: Liste aus `[Wartezeit in ms, Zeile]`. Jede Zeile wird sofort gezeichnet: `kopf` (zuerst; `art`: modell, linie, balken, kugeln, tabelle, diagramm, mathe, funktion), `koerper`, `strom`, `punkt`, `balken`, `kugel`, `zeile`, `knoten`, `kante`, `strecke`, `vieleck`, `winkel`, `formel`, `satz` (Text unter der Grafik) und `mal: (z) => {...}` für eigene Zeichenbefehle
- `mehr`: `{ text, kopf, werte, quelle }`

`mal` ist dein wichtigstes Werkzeug. Damit zeichnest du eigene Formen mit `z.s.teil(P, { id, spin, zug, dauer, reihe })`.
- `P` ist ein flaches Array mit 11 Werten pro Teilchen: `x, y, z, nx, ny, nz, r, g, b, a, größe` (Farben 0..1, y zeigt nach unten, Ursprung ist die Mitte der Grafik).
- `spin: 1` dreht mit dem 3D-Modell und wird über die Normale beleuchtet. Dann gilt die Einheit `z.mass` (Modellkoordinate × `z.mass` = Pixel). `spin: 0` ist flach.
- `zug` ist die Zeichendauer in Sekunden, `reihe(P, q, t)` liefert 0..1 und bestimmt die Reihenfolge.
- Antippbar wird etwas mit `z.treffer.push({ id, name, wert, info, d: (X, Y) => Abstand })` und derselben `id`. Unter 46 zählt als Treffer, der kleinste gewinnt.
- Platz für flache Grafiken: `z.l`, `z.r`, `z.o`, `z.u`. Helfer: `z.text`, `z.strich`, `z.punktlinie`, `z.fuellen`, `z.pfad`, `z.s.fluss` (wandernde Teilchen).
- Eine eigene Farbwelt legst du in deiner Datei an: `WELTEN.meinthema = { grund, tinte, leise, flaeche, farben: [6], form, add, halo, wirbel }`. `form`: 0 Quadrate, 1 weiche Punkte, 2 Druckpunkte. `add: true` leuchtet (nur dunkler Grund).

## Regeln
- **Vorrat:** Höchstens etwa 45 000 Teilchen pro Antwort (Startmotiv 30 000). Insgesamt gibt es 92 000, auf schwächeren Handys 48 000.
- Bei `add: true` addieren sich Farben zu Weiß. Dichte Stellen brauchen kleines `a`.
- Schrift in der Grafik ab 15 px, nie von Teilchen überlagert, Kontrast mindestens 4,5:1. Beschriftungen überlappen sich nicht, auch nicht beim Drehen.
- Alles in einfachem Deutsch. Fachwörter erklären. Überschriften höchstens zwei Zeilen, Text unter der Grafik höchstens drei Zeilen.
- **Fakten müssen stimmen.** Geänderte oder neue Zahlen im Netz nachprüfen und die Quelle in `mehr.quelle` nennen. Vereinfachungen offen sagen.
- Nur der Themen-Look darf wild sein. Keine Deko ohne Aussage.
- `node --check` auf deine Datei, Browser-Konsole ohne Fehler.

## Ablauf
1. Ein vorhandenes Thema und `zeichner.js` lesen, den jetzigen Stand ansehen.
2. Vorbilder suchen: mindestens fünf starke Beispiele (Fachillustration, Infografik, Ausstellung, Film, Punktwolken). In `inspiration/<thema>.md` notieren: Link, was daran stark ist, was du übernimmst. Ideen übernehmen, keine fremden Bilder oder Modelle kopieren.
3. Eine klare Bildidee wählen und bauen. Danach mindestens drei Runden: ansehen, größten Mangel benennen, verbessern. Startmotiv, Zeichenvorgang, fertiges Bild und Antippen prüfen.
