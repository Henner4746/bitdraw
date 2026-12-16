# Werkzeuge für die 3D-Formen

So wurde aus einem 3D-Modell eine Form der App. Die Modelle selbst liegen nicht hier, nur Skripte und Herkunftslisten. Alle Urheber stehen in [FORMEN.md](../FORMEN.md).

| Datei | Aufgabe |
|---|---|
| `wahl.txt`, `auswahl.json`, `auswahl2.json` | Welche Modelle ausgewählt wurden, mit Titel, Urheber, Lizenz und Quelle |
| `holen.py` | Prüft die Lizenz noch einmal in der Datei selbst, sortiert Verdächtiges aus und lädt den Rest |
| `wolke.py` | Macht aus einem Modell gleichmäßig verteilte Punkte mit Farbe, Richtung und Strich |
| `organe.py`, `planeten.py` | Sonderfälle: innere Organe aus Einzelteilen, Planeten aus Karten |
| `richten.py` | Dreht und säubert Formen, zeigt sie als Übersicht |
| `stellen.json`, `geprueft.json` | Punkte für Beschriftungen wie „Mähne“ oder „Rüssel“ |
| `katalog.py`, `bau.py` | Bauen daraus `app/formen.js` und `app/formen/*.bin` |

Eine Punktwolke ist so sortiert, dass schon jeder Anfang der Datei die ganze Form zeigt, nur gröber. Deshalb kann die App auf schwachen Handys einfach weniger Punkte nehmen.
