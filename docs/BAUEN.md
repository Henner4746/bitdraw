# Bauen und testen

## Im Browser

```
node tests/testserver.mjs
```

`http://localhost:8823/?zugang` öffnen. Die Beispiele und Mathe laufen echt. Für andere Fragen spielt der Testserver gespeicherte Antworten ab, zum Beispiel „wie macht ein windrad strom“. Alle stehen in [fragen.json](../tests/proben/fragen.json), andere Fragen beantwortet er nicht.

## Android-App

Ohne Gradle und ohne Bibliotheken, nur mit dem Android-SDK (Plattform 36, Build-Tools 36), einem JDK ab 17, `zip` und `openssl`:

```
export ANDROID_HOME=/pfad/zum/android-sdk
bash android/bauen.sh
```

Die fertige App liegt danach in `ausgabe/pixel-antwort.apk` und läuft ab Android 10. Beim ersten Mal entsteht ein eigener Signierschlüssel in `android/schluessel`. Heb ihn auf, sonst kannst du die App später nicht aktualisieren.

Zwei Dinge brauchen einen eigenen Webserver und sind ohne ihn abgeschaltet:

| Einstellung | Wofür | Was dort liegen muss |
|---|---|---|
| `UPDATE_URL` | Die App holt neue Versionen selbst | `version.json` und die APK |
| `ZEIG_URL` | Antworten als Link verschicken, seltene 3D-Formen nachladen | `ausgabe/zeig`, siehe unten |

Ohne `ZEIG_URL` kennt deine App die Formen, die hier in `app/formen` liegen. Die übrigen aus [FORMEN.md](../FORMEN.md) sind zu groß für das Repo.

## Web-Fassung

```
node web/bauen.mjs
node web/bauen.mjs zeig
```

Der erste Befehl baut `ausgabe/web`: die App zum Ausprobieren im Browser, mit Beispielen und Mathe, ohne eigene Fragen. Der zweite baut `ausgabe/zeig`: die Seite, auf der sich eine verschickte Antwort zeichnet. Die Antwort steckt im Link hinter dem `#`, der Server bekommt sie nie zu sehen.

Beides sind reine Dateien für jeden Webserver, ohne Schlüssel und ohne Verbindung zu anderen Diensten.

## Prüfungen

```
node tests/ki.test.mjs
node tests/modell.test.mjs
node tests/mathe.test.mjs
node tests/formeln.mjs
```

## Bilder der README

Siehe [werkstatt](../werkstatt/README.md).
