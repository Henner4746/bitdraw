# Werkstatt

Hier entstehen die Bilder der README. Beide Skripte starten den Testserver, öffnen Chrome, stellen die Uhr für jedes Bild von Hand weiter und packen das Ergebnis mit `webp.py` nach `docs/bilder/`.

```
pip install playwright pillow numpy
python werkstatt/aufnehmen.py            Handybilder aus der App: reise, aufbau, rundgang, gleichung, bremsweg
python werkstatt/seite.py                alles ohne Rahmen: kopf, galerie, nah, bauplan, mathe, schluessel, handy, karte
python werkstatt/seite.py kopf           nur eines davon
```

`seite.py` benutzt den Motor, die Baupläne, die 3D-Formen und das Licht der App auf einer leeren Bühne (`buehne.html`) in der Seitenfarbe von GitHub. Den Namen im Kopfbild ändert eine Zeile: `NAME` in `seite.py`.

Braucht Node und Google Chrome. Die Skripte sind für Windows geschrieben. Unter Linux und macOS den Schalter `--use-angle=d3d11` entfernen und für `consola.ttf` eine andere Festbreitenschrift eintragen.
