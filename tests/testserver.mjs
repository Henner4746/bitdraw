// Zeigt die App im Browser, ohne Handy, ohne Schlüssel und ohne Kosten: node tests/testserver.mjs [port]
// Gespeicherte Antworten aus tests/proben laufen Zeile für Zeile ein, so wie sonst der Datenstrom der Claude-API.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HIER = path.dirname(fileURLToPath(import.meta.url));
const APP = path.resolve(HIER, '../app');
const PORT = Number(process.argv[2]) || 8823;
const ART = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.txt': 'text/plain' };
const FRAGEN = JSON.parse(fs.readFileSync(path.join(HIER, 'proben/fragen.json'), 'utf8'));
const warte = (ms) => new Promise((r) => setTimeout(r, ms));

/** Spielt die gespeicherte Antwort ab, deren Stichwort in der Frage vorkommt. */
async function antworten(req, res) {
  let text = '';
  for await (const stueck of req) text += stueck;
  const k = JSON.parse(text);
  const letzte = k.messages.at(-1).content;
  const inhalt = Array.isArray(letzte) ? letzte.at(-1).text : letzte;
  const frage = (inhalt.split('<frage>')[1] || inhalt).toLowerCase();
  // Die zwei kleinen Nebenanfragen der App (Vorschau und zweiter Blick) bleiben hier unbeantwortet
  const treffer = inhalt.includes('<frage>') && FRAGEN.find((f) => f.worte.some((w) => frage.includes(w)));
  const ab = (e) => res.write(JSON.stringify(e) + '\n');
  res.writeHead(200, { 'Content-Type': 'application/x-ndjson; charset=utf-8', 'Cache-Control': 'no-store' });
  if (!treffer) {
    ab({ type: 'fehler', status: 400, error: { type: 'keine_probe', message: 'Dafür liegt keine Antwort in tests/proben.' } });
    res.end();
    return;
  }
  ab({ type: 'message_start', message: { usage: {} } });
  await warte(1800);
  for (const zeile of fs.readFileSync(path.join(HIER, 'proben', treffer.datei), 'utf8').split('\n').filter((z) => z.trim())) {
    if (res.destroyed) return;
    ab({ type: 'content_block_delta', delta: { type: 'text_delta', text: zeile + '\n' } });
    await warte(350);
  }
  ab({ type: 'message_delta', delta: { stop_reason: 'end_turn' }, usage: {} });
  ab({ type: 'message_stop' });
  res.end();
}

function datei(weg, res) {
  let f;
  if (weg === '/__huelle.js') f = path.join(HIER, 'huelle-test.js');
  else if (weg.startsWith('/__proben/')) f = path.join(HIER, 'proben', path.basename(decodeURIComponent(weg)));
  else f = path.join(APP, path.normalize(weg === '/' ? '/index.html' : decodeURIComponent(weg)));
  if (!f.startsWith(HIER + path.sep) && !f.startsWith(APP + path.sep)) { res.writeHead(403).end(); return; }
  fs.readFile(f, (fehler, daten) => {
    if (fehler) { res.writeHead(404).end(); return; }
    // Die nachgespielte Android-Hülle muss vor allen anderen Skripten da sein
    if (f === path.join(APP, 'index.html')) daten = String(daten).replace('<script src="schwarm.js">', '<script src="/__huelle.js"></script>\n<script src="schwarm.js">');
    res.writeHead(200, { 'Content-Type': (ART[path.extname(f)] || 'application/octet-stream') + '; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(daten);
  });
}

http.createServer((req, res) => {
  const { pathname } = new URL(req.url, 'http://localhost');
  if (pathname === '/__antwort' && req.method === 'POST') antworten(req, res).catch((e) => { console.error(e.message); res.end(); });
  else datei(pathname, res);
}).listen(PORT, '127.0.0.1', () => console.log(`BitDraw läuft auf http://localhost:${PORT}/?zugang`));
