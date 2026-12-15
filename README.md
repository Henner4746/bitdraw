<p align="center">
<picture>
  <source media="(prefers-reduced-motion: reduce) and (prefers-color-scheme: light)" srcset="docs/bilder/kopf-hell-still.webp">
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/bilder/kopf-dunkel-still.webp">
  <source media="(prefers-color-scheme: light)" srcset="docs/bilder/kopf-hell.webp">
  <img src="docs/bilder/kopf-dunkel.webp" width="1000" alt="Die Startseite der App im Querformat. Links steht eine Überschrift, rechts zerfällt ein Bild aus Teilchen und setzt sich zum nächsten zusammen: Saturn mit seinen Ringen, ein schlagendes Herz, eine Menschenmenge.">
</picture>
</p>

# Pixel-Antwort

Du stellst eine Frage, und die Antwort zeichnet sich vor deinen Augen: als 3D-Modell zum Drehen, als Diagramm, Tabelle, Graph oder Rechenweg. Alles besteht aus bis zu 92.000 Teilchen, die sich für jede Antwort neu zusammensetzen.

Pixel-Antwort ist eine Android-App. Den Bauplan jeder Zeichnung schreibt die KI Claude, gezeichnet wird auf dem Handy.

> **Stand:** Version 0.9, noch nicht im Store. „Pixel-Antwort“ ist ein Arbeitsname. Für eigene Fragen brauchst du einen eigenen Claude-API-Schlüssel, und jede Frage kostet Geld. Beispiele und Mathe gehen ohne.

## So entsteht eine Antwort

<p align="center">
<picture>
  <source media="(prefers-reduced-motion: reduce) and (prefers-color-scheme: light)" srcset="docs/bilder/aufbau-hell-still.webp">
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/bilder/aufbau-dunkel-still.webp">
  <source media="(prefers-color-scheme: light)" srcset="docs/bilder/aufbau-hell.webp">
  <img src="docs/bilder/aufbau-dunkel.webp" width="840" alt="Links erscheinen nacheinander die Zeilen, die Claude schreibt. Rechts setzt die App aus jeder Zeile im selben Moment ein Stück zusammen, bis ein beschrifteter Elefant dasteht.">
</picture>
</p>

1. **Claude schreibt einen Bauplan, kein Bild.** Jede Zeile ist ein Teil der Zeichnung: ein Körper, ein Balken, eine Beschriftung, ein Satz. Für Zahlen und Aktuelles sucht Claude vorher im Netz und nennt die Quelle.
2. **Die App prüft jede Zeile.** Nur bekannte Felder in sinnvollen Grenzen kommen durch. Code aus einer Antwort wird nie ausgeführt.
3. **Die Teilchen fliegen los, sobald eine Zeile da ist.** Der Motor ist selbst geschrieben und läuft mit WebGL 2 auf der Grafikkarte, mit Licht, Schatten und Verdeckung.

Links steht der echte, gekürzte Bauplan. Die Antwort war gespeichert und läuft hier etwas zügiger ein als über das Netz.

## Frei gezeichnet

Diese Baupläne hat Claude allein geschrieben, nach den Zeichenregeln der App. Die Bilder zeigen sie unverändert.

<p align="center">
<img src="docs/bilder/hai.webp" width="260" alt="Antwort auf die Frage, wie ein Hai aussieht: ein 3D-Hai mit beschrifteter Rückenflosse, Kiemen und Maul auf einem dunklen Meeresboden">
&nbsp;
<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/bilder/tempo-still.webp">
  <img src="docs/bilder/tempo.webp" width="260" alt="Antwort auf die Frage nach den schnellsten Tieren: Teilchen fliegen zu sechs Balken zusammen, der Wanderfalke führt mit 389 km/h">
</picture>
&nbsp;
<img src="docs/bilder/rakete.webp" width="260" alt="Antwort auf die Frage, wie eine Rakete ins All kommt: eine Rakete mit beschrifteten Tanks, Triebwerk und heißem Gas">
</p>

Eine Antwort kann ein 3D-Modell, ein Balkendiagramm, ein Verlauf, ein Größenvergleich, eine Tabelle, ein Ablauf oder ein Rechenweg sein. Modelle drehst du mit dem Finger, Teile erklären sich beim Antippen. Rezepte, Mails und Code gibt es zusätzlich als Text zum Kopieren.

## Von Hand gestaltet

Sechs Beispielfragen sind von Hand ausgearbeitet. Sie liegen in der App und brauchen weder Schlüssel noch Netz.

<p align="center">
<img src="docs/bilder/planeten.webp" width="260" alt="Planeten im echten Größenverhältnis: Jupiter und Saturn groß, darunter Uranus und Neptun, ganz klein Erde, Venus, Mars und Merkur, links der Rand der Sonne">
&nbsp;
<img src="docs/bilder/herz.webp" width="260" alt="Ein Herz aus Muskelfasern, rot für frisches und blau für verbrauchtes Blut, mit beschrifteten Adern">
&nbsp;
<img src="docs/bilder/menschen.webp" width="260" alt="Die Weltbevölkerung als Stadion: Jeder Punkt steht für eine Million Menschen, in der Mitte die Zahl 8,2 Milliarden">
</p>

Wie so ein Thema entsteht, steht in [THEMA.md](THEMA.md). Die Vorbilder dazu stehen in [inspiration](inspiration).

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

Gleichungen und Funktionen gehen an einen eigenen Rechner, nicht an die KI. Er zeigt jeden Umformungsschritt, zeichnet den Graphen und läuft ohne Netz. Im Dreieck wandern wirklich 400 gezählte Punkte in zwei Quadrate mit 300 und 100.

## Schlüssel und Kosten

- **Eigener Schlüssel:** Du legst ihn in der [Claude Console](https://platform.claude.com/settings/keys) an und lädst dort Guthaben auf. Ein Claude-Abo gilt dafür nicht.
- **Preis:** Die App rechnet im Schnitt mit etwa 5 Cent pro Frage. Das ist eine Schätzung, genau steht es in der Claude Console. Du wählst zwischen drei Modellen und kannst eine Monatsgrenze setzen.
- **Sicherheit:** Der Schlüssel liegt verschlüsselt auf dem Handy, das Geheimnis dazu im Schlüsselspeicher von Android. Die Web-Oberfläche bekommt ihn nie zu sehen.
- **Deine Fragen** gehen direkt vom Handy an Anthropic. Einen Server dazwischen gibt es nicht. Wenn du sprichst statt tippst, wandelt die Spracherkennung deines Handys das in Text um.

## Im Browser ausprobieren

Das geht ohne Handy, ohne Schlüssel und ohne Kosten. Du brauchst nur [Node](https://nodejs.org):

```
node tests/testserver.mjs
```

Dann `http://localhost:8823/?zugang` öffnen. Die Beispiele und Mathe laufen echt. Für andere Fragen spielt der Testserver gespeicherte Antworten ab, zum Beispiel „zeig mir einen elefant“ oder „wie sieht ein windrad innen aus“. Alle stehen in [fragen.json](tests/proben/fragen.json), andere Fragen beantwortet er nicht.

## Die App bauen

Ohne Gradle und ohne Bibliotheken, nur mit dem Android-SDK (Plattform 36, Build-Tools 36), einem JDK ab 17, `zip` und `openssl`:

```
export ANDROID_HOME=/pfad/zum/android-sdk
bash android/bauen.sh
```

Die fertige App liegt danach in `ausgabe/pixel-antwort.apk` und läuft ab Android 10. Beim ersten Mal entsteht ein eigener Signierschlüssel in `android/schluessel`. Heb ihn auf, sonst kannst du die App später nicht aktualisieren.

## Was wo liegt

| Ordner | Inhalt |
|---|---|
| [`app`](app) | Die ganze Oberfläche in HTML, CSS und JavaScript, ohne Abhängigkeiten |
| [`app/schwarm.js`](app/schwarm.js) | Teilchen-Motor |
| [`app/zeichner.js`](app/zeichner.js), [`app/modell.js`](app/modell.js) | Machen aus Bauplan-Zeilen Grafiken und 3D-Körper |
| [`app/mathe.js`](app/mathe.js) | Rechner und Formelsatz |
| [`app/ki.js`](app/ki.js) | Auftrag an Claude, Prüfung jeder Zeile, Kosten |
| [`app/themen`](app/themen) | Die von Hand gestalteten Beispiele |
| [`android`](android) | Hülle in reinem Java: Schlüsselspeicher, Verbindung zur API, Teilen, Sprache |
| [`tests`](tests) | Prüfungen und Testserver, zum Beispiel `node tests/mathe.test.mjs` |
| [`werkstatt`](werkstatt) | Nimmt die Bilder dieser Seite aus der App auf |

## Was noch fehlt

- Mit einem echten API-Schlüssel ist die App noch nicht durchgetestet. Die Antworten hier stammen von Claude, kamen aber über eine Testumgebung.
- Fragen zu eigenen Fotos, Videos und Links zum Teilen gibt es noch nicht.
- Claude kann sich irren, und manche Figur gerät schief. Vereinfachungen stehen dabei, Quellen werden verlinkt.
- Die Oberfläche gibt es nur auf Deutsch.

Schrift und Landkarten stammen von anderen, siehe [FREMDES.md](FREMDES.md). Eine Lizenz für den Code ist noch nicht festgelegt.

<p align="center"><sub>Gebaut von Henrik</sub></p>
