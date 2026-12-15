<p align="center">
<picture>
  <source media="(prefers-reduced-motion: reduce) and (prefers-color-scheme: light)" srcset="docs/bilder/kopf-hell-still.webp">
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/bilder/kopf-dunkel-still.webp">
  <source media="(prefers-color-scheme: light)" srcset="docs/bilder/kopf-hell.webp">
  <img src="docs/bilder/kopf-dunkel.webp" width="1000" alt="Der Schriftzug Pixel-Antwort neben Saturn, beides aus Teilchen. Beides zerfällt, aus dem Staub schreibt sich die Frage „Wie sieht ein Löwe aus?“, und die Buchstaben werden zu einem Löwen, der sich dreht.">
</picture>
</p>

# Pixel-Antwort

Eine Android-App, die Antworten zeichnet statt schreibt. Du fragst, die KI Claude entwirft einen Bauplan, und auf deinem Handy fliegen Teilchen zu einem 3D-Modell, einem Diagramm oder einem Rechenweg zusammen.

> **Stand:** Version 0.9, noch nicht im Store, der Name ist vorläufig. Eigene Fragen brauchen einen eigenen Claude-API-Schlüssel und kosten Geld. Beispiele und Mathe gehen ohne.

<p align="center">
<picture>
  <source media="(prefers-reduced-motion: reduce) and (prefers-color-scheme: light)" srcset="docs/bilder/streifen-bauplan-hell-still.webp">
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/bilder/streifen-bauplan-dunkel-still.webp">
  <source media="(prefers-color-scheme: light)" srcset="docs/bilder/streifen-bauplan-hell.webp">
  <img src="docs/bilder/streifen-bauplan-dunkel.webp" width="1000" alt="Vier Textzeilen wie form: kugel fliegen auseinander und werden zu Kugel, Kegel, Ring und Löwe">
</picture>
</p>

## Aus einer Zeile wird ein Körper

Claude schickt kein Bild, sondern Zeile für Zeile einen Bauplan. Die App prüft jede Zeile und zeichnet sie sofort. Code aus einer Antwort wird nie ausgeführt.

<p align="center">
<picture>
  <source media="(prefers-reduced-motion: reduce) and (prefers-color-scheme: light)" srcset="docs/bilder/aufbau-hell-still.webp">
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/bilder/aufbau-dunkel-still.webp">
  <source media="(prefers-color-scheme: light)" srcset="docs/bilder/aufbau-hell.webp">
  <img src="docs/bilder/aufbau-dunkel.webp" width="840" alt="Links erscheinen nacheinander die Zeilen, die Claude schreibt. Rechts setzt die App aus jeder Zeile im selben Moment ein Stück zusammen, bis ein beschrifteter Elefant dasteht.">
</picture>
</p>

<p align="center"><sub>Echte App, echter Bauplan. Die Antwort war gespeichert und läuft etwas schneller ein als über das Netz.</sub></p>

## Zwölf Fragen

<p align="center">
<picture>
  <source media="(max-width: 600px) and (prefers-reduced-motion: reduce) and (prefers-color-scheme: light)" srcset="docs/bilder/galerie-handy-hell-still.webp">
  <source media="(max-width: 600px) and (prefers-reduced-motion: reduce)" srcset="docs/bilder/galerie-handy-dunkel-still.webp">
  <source media="(max-width: 600px) and (prefers-color-scheme: light)" srcset="docs/bilder/galerie-handy-hell.webp">
  <source media="(max-width: 600px)" srcset="docs/bilder/galerie-handy-dunkel.webp">
  <source media="(prefers-reduced-motion: reduce) and (prefers-color-scheme: light)" srcset="docs/bilder/galerie-hell-still.webp">
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/bilder/galerie-dunkel-still.webp">
  <source media="(prefers-color-scheme: light)" srcset="docs/bilder/galerie-hell.webp">
  <img src="docs/bilder/galerie-dunkel.webp" width="1000" alt="Zwölf Antworten als drehbare Figuren mit ihrer Frage darunter: Löwe, Herz, Hai, Saturn, Rakete, Dreieck mit Quadraten, Katze, Topf mit Linsensuppe, Menschenmenge, Spinnennetz, Elefant und Windrad">
</picture>
</p>

Löwe, Hai, Rakete, Katze, Suppe, Spinne, Elefant und Windrad hat Claude allein gezeichnet. Herz, Saturn, Dreieck und Menschenmenge sind von Hand gestaltet und liegen in der App. In der App stehen sie mit Beschriftung da, du drehst sie mit dem Finger, und jedes Teil erklärt sich beim Antippen.

## Näher ran

<p align="center">
<picture>
  <source media="(prefers-reduced-motion: reduce) and (prefers-color-scheme: light)" srcset="docs/bilder/nah-hell-still.webp">
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/bilder/nah-dunkel-still.webp">
  <source media="(prefers-color-scheme: light)" srcset="docs/bilder/nah-hell.webp">
  <img src="docs/bilder/nah-dunkel.webp" width="900" alt="Die Kamera fährt in den Ring des Saturn hinein, bis aus der Fläche einzelne runde Teilchen werden, und wieder heraus">
</picture>
</p>

Alles besteht aus Punkten, auch Schrift und Schatten. Bis zu 92.000 bewegt der selbst geschriebene Motor auf der Grafikkarte des Handys, auf schwächeren Geräten 48.000.

<p align="center">
<picture>
  <source media="(prefers-reduced-motion: reduce) and (prefers-color-scheme: light)" srcset="docs/bilder/streifen-mathe-hell-still.webp">
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/bilder/streifen-mathe-dunkel-still.webp">
  <source media="(prefers-color-scheme: light)" srcset="docs/bilder/streifen-mathe-hell.webp">
  <img src="docs/bilder/streifen-mathe-dunkel.webp" width="1000" alt="Aus 3x + 5 = 20 wird 3x = 15, daraus x = 5">
</picture>
</p>

## Mathe rechnet die App selbst

<p align="center">
<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/bilder/gleichung-still.webp">
  <img src="docs/bilder/gleichung.webp" width="260" alt="Jemand tippt 3x + 5 = 20 ein. Saturn zerfällt, daraus werden zwei Geraden, die sich bei x = 5 schneiden, und darunter der Rechenweg">
</picture>
&nbsp;&nbsp;&nbsp;
<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/bilder/dreieck-still.webp">
  <img src="docs/bilder/dreieck.webp" width="260" alt="Die Höhe im gleichseitigen Dreieck: 400 Punkte aus einem Quadrat füllen genau zwei kleinere Quadrate, darunter entsteht die Formel">
</picture>
</p>

Gleichungen und Funktionen löst ein eigener Rechner, mit jedem Schritt und ohne Netz. Im Dreieck wandern wirklich 400 gezählte Punkte in zwei Quadrate mit 300 und 100.

<p align="center">
<picture>
  <source media="(prefers-reduced-motion: reduce) and (prefers-color-scheme: light)" srcset="docs/bilder/streifen-schluessel-hell-still.webp">
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/bilder/streifen-schluessel-dunkel-still.webp">
  <source media="(prefers-color-scheme: light)" srcset="docs/bilder/streifen-schluessel-hell.webp">
  <img src="docs/bilder/streifen-schluessel-dunkel.webp" width="1000" alt="Eine Reihe Punkte wie in einem Passwortfeld wird zu einem goldenen Schlüssel, der sich dreht">
</picture>
</p>

## Dein Schlüssel, deine Kosten

Du holst dir einen API-Schlüssel in der [Claude Console](https://platform.claude.com/settings/keys). Ein Claude-Abo gilt dafür nicht. Die App schätzt im Schnitt 5 Cent pro Frage und hält sich an deine Monatsgrenze. Der Schlüssel liegt verschlüsselt auf dem Handy, und deine Fragen gehen direkt an Anthropic, ohne Server dazwischen.

<p align="center">
<picture>
  <source media="(prefers-reduced-motion: reduce) and (prefers-color-scheme: light)" srcset="docs/bilder/streifen-handy-hell-still.webp">
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/bilder/streifen-handy-dunkel-still.webp">
  <source media="(prefers-color-scheme: light)" srcset="docs/bilder/streifen-handy-hell.webp">
  <img src="docs/bilder/streifen-handy-dunkel.webp" width="1000" alt="Der Befehl bash android/bauen.sh wird zu einem Handy, vor dessen Bildschirm ein kleiner Saturn schwebt">
</picture>
</p>

## Selbst ausprobieren

Im Browser, ohne Schlüssel und ohne Kosten, nur mit [Node](https://nodejs.org):

```
node tests/testserver.mjs
```

Dann `http://localhost:8823/?zugang` öffnen und zum Beispiel „zeig mir einen elefant“ fragen. Wie du daraus die Android-App baust, steht in [BAUEN.md](docs/BAUEN.md).

<details>
<summary><b>Was noch fehlt</b></summary>

- Mit einem echten API-Schlüssel ist die App noch nicht durchgetestet. Die Antworten hier stammen von Claude, kamen aber über eine Testumgebung.
- Fragen zu eigenen Fotos, Videos und Links zum Teilen gibt es noch nicht.
- Claude kann sich irren, und manche Figur gerät schief.
- Die Oberfläche gibt es nur auf Deutsch.

</details>

<details>
<summary><b>Was wo liegt</b></summary>

| Ordner | Inhalt |
|---|---|
| [`app`](app) | Die ganze Oberfläche in HTML, CSS und JavaScript, ohne Abhängigkeiten |
| [`app/schwarm.js`](app/schwarm.js) | Teilchen-Motor |
| [`app/zeichner.js`](app/zeichner.js), [`app/modell.js`](app/modell.js) | Machen aus Bauplan-Zeilen Grafiken und 3D-Körper |
| [`app/mathe.js`](app/mathe.js) | Rechner und Formelsatz |
| [`app/ki.js`](app/ki.js) | Auftrag an Claude, Prüfung jeder Zeile, Kosten |
| [`app/themen`](app/themen) | Die von Hand gestalteten Beispiele, Anleitung in [THEMA.md](THEMA.md), Vorbilder in [inspiration](inspiration) |
| [`android`](android) | Hülle in reinem Java: Schlüsselspeicher, Verbindung zur API, Teilen, Sprache |
| [`web`](web) | Baut eine Fassung für den Browser |
| [`tests`](tests) | Prüfungen und Testserver |
| [`werkstatt`](werkstatt) | Nimmt die Bilder dieser Seite mit dem Motor der App auf |

</details>

Schrift und Landkarten stammen von anderen, siehe [FREMDES.md](FREMDES.md). Eine Lizenz für den Code ist noch nicht festgelegt.

<p align="center"><sub>Gebaut von Henrik</sub></p>
