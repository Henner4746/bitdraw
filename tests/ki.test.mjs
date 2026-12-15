// Prüft die Anbindung ohne Netz: Datenstrom, Filter gegen unsinnige oder böswillige Zeilen, Fehler, Kosten.
import fs from 'node:fs'; import vm from 'node:vm'; import { fileURLToPath } from 'node:url';
const quelle = fs.readFileSync(fileURLToPath(new URL('../app/ki.js', import.meta.url)), 'utf8');
let gut = 0, schlecht = 0; const ist = (b, t) => { if (b) gut++; else { schlecht++; console.log('FEHLER', t); } };
const neu = () => { const sp = new Map(), window = { rechenPlan: (t) => ({ rechnung: true, t }) }, ctx = vm.createContext({ window, localStorage: { getItem: (k) => sp.get(k) ?? null, setItem: (k, v) => sp.set(k, v) }, console }); vm.runInContext(quelle, ctx); return window.KI; };
const strom = (text, schluss = 'end_turn', stueck = 7) => (koerper, rein) => { rein({ type: 'message_start', message: { usage: { input_tokens: 100, cache_read_input_tokens: 4000, output_tokens: 1 } } }); rein({ type: 'content_block_start', content_block: { type: 'text' } }); for (let i = 0; i < text.length; i += stueck) rein({ type: 'content_block_delta', delta: { type: 'text_delta', text: text.slice(i, i + stueck) } }); rein({ type: 'content_block_stop' }); rein({ type: 'message_delta', delta: { stop_reason: schluss }, usage: { output_tokens: 1000 } }); rein({ type: 'message_stop' }); };
const lauf = async (KI, a, frage = 'Test') => { KI.attrappe = a; const e = {}, z = []; try { for await (const [, q] of KI.fragen(frage, [], e, () => {})) z.push(q); } catch (f) { return { z, e, f }; } return { z, e }; };

const KI = neu(), beispiel = KI.AUFTRAG.split('BEISPIEL')[1].split('\n').slice(1).join('\n');
let r = await lauf(KI, strom(beispiel)); ist(!r.f, 'Beispiel läuft: ' + (r.f && r.f.art)); ist(r.z.length === 9 && r.z[0].kopf.art === 'modell' && r.e.welt === 'pixel', 'Beispiel vollständig ' + r.z.length); ist(r.e.weiterFrage.startsWith('Was bedeutet') && r.e.mehr.text.includes('Grafit'), 'mehr und weiter');
ist(Math.abs(KI.kosten().summe - (100 * 4 + 4000 * .2 + 1000 * 20) / 1e6) < 1e-9, 'Kosten ' + KI.kosten().summe);
r = await lauf(KI, strom('```json\nHier kommt es:\n' + beispiel + '\n```')); ist(r.z.length === 9, 'Text drumherum stört nicht');
r = await lauf(KI, strom('{"rechnung":"3x + 5 = 20"}')); ist(r.e.rechnung && r.e.rechnung.t === '3x + 5 = 20', 'Rechnung geht an das Gerät');
for (const [s, t, a] of [[401, 'authentication_error', 'schluessel'], [429, 'rate_limit_error', 'zuviel'], [529, 'overloaded_error', 'voll'], [0, '', 'netz'], [403, 'permission_error', 'rechte'], [400, 'invalid_request_error', 'sonst']]) { r = await lauf(KI, (k, rein) => rein({ type: 'fehler', status: s, error: { type: t, message: 'x' } })); ist(r.f && r.f.art === a, `Fehler ${s} → ${r.f && r.f.art}`); }
r = await lauf(KI, (k, rein) => rein({ type: 'fehler', status: 400, error: { type: 'invalid_request_error', message: 'Your credit balance is too low' } })); ist(r.f.art === 'guthaben', 'Guthaben');
r = await lauf(KI, strom('', 'refusal')); ist(r.f.art === 'abgelehnt', 'Ablehnung'); r = await lauf(KI, strom('Tut mir leid.')); ist(r.f.art === 'leer', 'Leere Antwort');
KI.profil.grenze = .001; r = await lauf(KI, strom(beispiel)); ist(r.f.art === 'grenze', 'Monatsgrenze'); KI.profil.grenze = 5;

// So kam es wirklich an: Satz vor der Suche, dann die Antwort ohne Zeilenumbruch, am Ende eine Quellenliste
r = await lauf(KI, strom('Aktuelle Preise brauchen eine Suche.' + beispiel + '\n\nQuellen:\n- [Seite](https://a.de)')); ist(!r.f && r.z.length === 9, 'Satz vor der ersten Klammer ' + r.z.length);
r = await lauf(KI, strom(beispiel.replace('{"mehr"', '{"satz":"' + 'lang '.repeat(30) + '"}\n{"mehr"'))); ist(r.z.filter((q) => q.satz).length === 2, 'Zu langer Text wird gekürzt');
// Filter
const p = (kopf, zeile) => { const st = {}; const k = KI.pruefen(JSON.stringify({ kopf }), st); return k && KI.pruefen(JSON.stringify(zeile), st); };
const modell = { art: 'modell', welt: 'glut', titel: 'x' };
ist(p(modell, { mal: 'alert(1)' }) === null && p(modell, { kurve: { f: 'x' } }) === null, 'Befehle nur für Themen werden verworfen');
ist(p(modell, { koerper: { form: 'kugel', r: 'NaN' } }) === null && p(modell, { koerper: { form: 'bombe', r: 1 } }) === null, 'Unsinnige Körper'); const gross = p(modell, { koerper: { form: 'kugel', r: 1e9, pos: [1e9, 0, 0], fremd: 1 } }).koerper; ist(gross.r[0] === 2 && gross.pos[0] === 3 && !('fremd' in gross), 'Grenzen');
ist(p({ art: 'linie', x: [5, 5], y: [0, 1] }, {}) === null, 'Leere Achse'); ist(p({ art: 'linie', x: [0, 10], y: [0, 1] }, { punkt: { x: 99, y: -5 } }).punkt.x === 10, 'Punkt bleibt im Bild');
ist(p({ art: 'tabelle', spalten: ['a', 'b'], zeilen: 3 }, { zeile: { name: 'n', werte: ['1'] } }) === null, 'Zu wenige Werte'); let tief = 'x'; for (let i = 0; i < 50; i++) tief = { wurzel: tief }; ist(p({ art: 'mathe', raum: [0, 0, 1, 1] }, { formel: { satz: [tief] } }) === null, 'Zu tiefe Formel');
const st = {}; KI.pruefen(JSON.stringify({ kopf: modell }), st); KI.pruefen('{"mehr":{"text":"t","quelle":["x","javascript:alert(1)"]}}', st); ist(!st.mehr.quelle, 'Nur https-Quellen'); ist(KI.pruefen('{kaputt', st) === null && KI.pruefen('[1]', st) === null && KI.pruefen('null', st) === null, 'Kaputte Zeilen');

// Anfrage
const a = KI.anfrage('Hallo', [{ frage: 'a', roh: 'b' }]); ist(a.model === 'claude-opus-5-5' && a.output_config.effort === 'low' && a.fallbacks === 'default' && a.messages.length === 3 && !('temperature' in a), 'Anfrage'); KI.profil.modell = 'claude-haiku-5-5'; KI.profil.gruendlich = true; const b = KI.anfrage('Hallo', []); ist(!b.fallbacks && b.output_config.effort === 'high', 'Haiku ohne Ersatzmodell'); ist(a.system[0].text === b.system[0].text, 'Auftrag bleibt gleich (Zwischenspeicher)');
console.log(`${gut} bestanden, ${schlecht} fehlgeschlagen`); process.exit(schlecht ? 1 : 0);
