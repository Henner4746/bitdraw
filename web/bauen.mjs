// Baut die Web-Fassung: node web/bauen.mjs → ausgabe/web
// Reine Dateien für jeden Webserver, ohne Schlüssel, ohne Netzanfragen. Beispiele, gespeicherte Antworten und Mathe laufen, eigene Fragen nicht.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ORT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), ZIEL = path.join(ORT, 'ausgabe/web');
const ADRESSE = process.env.ADRESSE || '';   // volle Adresse mit / am Ende, nur für das Vorschaubild geteilter Links
const lies = (f) => fs.readFileSync(path.join(ORT, f), 'utf8'), schreib = (f, t) => fs.writeFileSync(path.join(ZIEL, f), t);
const ersetze = (t, alt, neu) => { if (!t.includes(alt)) throw new Error('Nicht gefunden: ' + alt); return t.replace(alt, () => neu); };

fs.rmSync(ZIEL, { recursive: true, force: true });
fs.cpSync(path.join(ORT, 'app'), ZIEL, { recursive: true });
fs.copyFileSync(path.join(ORT, 'docs/bilder/vorschau.jpg'), path.join(ZIEL, 'vorschau.jpg'));

// Die gespeicherten Fragen sind getippt wie im Alltag, hier stehen sie sauber geschrieben
const SAUBER = {'elefant': 'Zeig mir einen Elefanten', 'hai': 'Wie sieht ein Hai aus?', 'loewe': 'Wie sieht ein Löwe aus?', 'katze': 'Warum schnurren Katzen?', 'windrad': 'Wie sieht ein Windrad innen aus?', 'rakete': 'Wie kommt eine Rakete ins All?', 'linsensuppe': 'Hast du ein einfaches Rezept für Linsensuppe?'};
const proben = JSON.parse(lies('tests/proben/fragen.json')).map((f) => ({ id: f.datei.replace('.jsonl', ''), frage: SAUBER[f.datei.replace('.jsonl', '')] || f.frage, worte: f.worte, roh: lies('tests/proben/' + f.datei).trim() }));
schreib('vorab.js', 'window.ANTWORTEN = [];\n');
schreib('proben.js', `window.PROBEN = ${JSON.stringify(proben)};\n`);
fs.copyFileSync(path.join(ORT, 'web/web.js'), path.join(ZIEL, 'web.js'));
fs.copyFileSync(path.join(ORT, 'web/web.css'), path.join(ZIEL, 'web.css'));

let html = lies('app/index.html');
html = html.replace(/<script>if \(new URLSearchParams[^\n]*<\/script>\n/, '');
html = ersetze(html, '<script>window.ANTWORTEN = [];</script>', '<script src="vorab.js"></script>');
html = ersetze(html, '<script src="bedienung.js"></script>', '<script src="proben.js"></script>\n<script src="web.js"></script>\n<script src="bedienung.js"></script>');
html = ersetze(html, '<link rel="stylesheet" href="stil.css">', `<link rel="stylesheet" href="stil.css">
<link rel="stylesheet" href="web.css">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self' data: blob:; base-uri 'none'; form-action 'none'">
<meta name="description" content="Frag etwas, und die Antwort zeichnet sich vor deinen Augen. Beispiele und Mathe zum Ausprobieren, direkt im Browser.">
<meta property="og:title" content="Pixel-Antwort">
<meta property="og:description" content="Frag etwas. Die Antwort zeichnet sich vor dir.">
<meta property="og:image" content="${ADRESSE}vorschau.jpg">`);
if (/<script>/.test(html)) throw new Error('Es ist noch ein Skript in der Seite, das die Schutzregel sperren würde');
schreib('index.html', html);
const groesse = fs.readdirSync(ZIEL, { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).reduce((s, e) => s + fs.statSync(path.join(e.parentPath, e.name)).size, 0);
console.log(`ausgabe/web: ${(groesse / 1e3).toFixed(0)} KB`);
