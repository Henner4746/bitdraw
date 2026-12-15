# Werkstatt

Hier entstehen die Bilder der README. `aufnehmen.py` startet den Testserver, öffnet die App in Chrome, stellt die Uhr der Seite für jedes Bild von Hand weiter und packt das Ergebnis mit `webp.py` nach `docs/bilder/`.

```
pip install playwright pillow numpy
python werkstatt/aufnehmen.py            alle Bilder
python werkstatt/aufnehmen.py kopf       nur eines: kopf, aufbau, tempo, gleichung, dreieck, fotos, karte
```

Braucht Node und Google Chrome. Das Skript ist für Windows geschrieben. Unter Linux und macOS den Schalter `--use-angle=d3d11` entfernen und für `consola.ttf` eine andere Festbreitenschrift eintragen.
