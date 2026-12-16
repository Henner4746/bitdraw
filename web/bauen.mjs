// Baut die App für den Browser, als reine Dateien für jeden Webserver:
//   node web/bauen.mjs        → ausgabe/web    zum Ausprobieren: Beispiele und Mathe, keine eigenen Fragen, keine Anfragen nach außen
//   node web/bauen.mjs zeig   → ausgabe/zeig   die Seite, auf der sich eine geteilte Antwort zeichnet
// ADRESSE=https://…/ ist die spätere Adresse mit / am Ende, für das Vorschaubild geteilter Links.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ART = process.argv[2] === 'zeig' ? 'zeig' : 'web', ADRESSE = process.env.ADRESSE || '';
const ORT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), ZIEL = path.join(ORT, 'ausgabe', ART);
const lies = (f) => fs.readFileSync(path.join(ORT, f), 'utf8'), schreib = (f, t) => fs.writeFileSync(path.join(ZIEL, f), t);
const ersetze = (t, alt, neu) => { if (!t.includes(alt)) throw new Error('Nicht gefunden: ' + alt); return t.replace(alt, () => neu); };
if (ADRESSE && !/^https:\/\/[\w./-]+\/$/.test(ADRESSE)) throw new Error('ADRESSE muss mit https:// beginnen und mit / enden');

fs.rmSync(ZIEL, { recursive: true, force: true });
fs.cpSync(path.join(ORT, 'app'), ZIEL, { recursive: true });
fs.copyFileSync(path.join(ORT, 'docs/bilder/vorschau.jpg'), path.join(ZIEL, 'vorschau.jpg'));

const TEXT = ART === 'web'
  ? { titel: 'BitDraw', kurz: 'Frag etwas. Die Antwort zeichnet sich vor dir.', lang: 'Frag etwas, und die Antwort zeichnet sich vor deinen Augen. Beispiele und Mathe zum Ausprobieren, direkt im Browser.' }
  : { titel: 'Eine Antwort, die sich zeichnet', kurz: 'Öffne sie und sieh zu, wie sie aus Tausenden Teilchen entsteht.', lang: 'Jemand hat dir eine Antwort geschickt. Sie zeichnet sich vor dir aus Tausenden Teilchen.' };
let html = lies('app/index.html');
html = ersetze(html, '<title>BitDraw</title>', `<title>${TEXT.titel}</title>
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; connect-src 'self'; img-src 'self' data: blob:; media-src blob:; base-uri 'none'; form-action 'none'">
<meta name="description" content="${TEXT.lang}">
<meta property="og:title" content="${TEXT.titel}">
<meta property="og:description" content="${TEXT.kurz}">
<meta property="og:image" content="${ADRESSE}vorschau.jpg">`);
if (ART === 'web') {
  for (const f of ['web.js', 'web.css']) fs.copyFileSync(path.join(ORT, 'web', f), path.join(ZIEL, f));
  html = ersetze(html, '<link rel="stylesheet" href="stil.css">', '<link rel="stylesheet" href="stil.css">\n<link rel="stylesheet" href="web.css">');
  html = ersetze(html, '<script src="bedienung.js"></script>', '<script src="web.js"></script>\n<script src="bedienung.js"></script>');
} else {
  html = ersetze(html, '<html lang="de">', '<html lang="de" data-schau>');
  html = ersetze(html, '<meta name="description"', '<meta name="robots" content="noindex">\n<meta name="description"');
  if (ADRESSE) schreib('formen.js', ersetze(lies('app/formen.js'), 'window.FORMEN_ORT = ""', `window.FORMEN_ORT = "${ADRESSE}"`));
}
if (/<script>/.test(html)) throw new Error('Es ist noch ein Skript in der Seite, das die Schutzregel sperren würde');
schreib('index.html', html);
const groesse = fs.readdirSync(ZIEL, { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).reduce((s, e) => s + fs.statSync(path.join(e.parentPath, e.name)).size, 0);
console.log(`ausgabe/${ART}: ${(groesse / 1e6).toFixed(1)} MB`);
