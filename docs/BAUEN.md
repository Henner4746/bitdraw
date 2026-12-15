# Bauen und testen

## Im Browser

```
node tests/testserver.mjs
```

`http://localhost:8823/?zugang` öffnen. Die Beispiele und Mathe laufen echt. Für andere Fragen spielt der Testserver gespeicherte Antworten ab, zum Beispiel „wie sieht ein windrad innen aus“. Alle stehen in [fragen.json](../tests/proben/fragen.json), andere Fragen beantwortet er nicht.

## Android-App

Ohne Gradle und ohne Bibliotheken, nur mit dem Android-SDK (Plattform 36, Build-Tools 36), einem JDK ab 17, `zip` und `openssl`:

```
export ANDROID_HOME=/pfad/zum/android-sdk
bash android/bauen.sh
```

Die fertige App liegt danach in `ausgabe/pixel-antwort.apk` und läuft ab Android 10. Beim ersten Mal entsteht ein eigener Signierschlüssel in `android/schluessel`. Heb ihn auf, sonst kannst du die App später nicht aktualisieren.

## Web-Fassung

```
node web/bauen.mjs
```

In `ausgabe/web` liegen danach reine Dateien für jeden Webserver, ohne Schlüssel und ohne Verbindung zu anderen Diensten. Es laufen die Beispiele, die gespeicherten Antworten und Mathe. Eigene Fragen gehen dort nicht.

## Prüfungen

```
node tests/ki.test.mjs
node tests/modell.test.mjs
node tests/mathe.test.mjs
```

## Bilder der README

Siehe [werkstatt](../werkstatt/README.md).
