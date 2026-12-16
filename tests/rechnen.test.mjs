// Prüft app/rechnen.js gegen eine unabhängige Rechnung und ob jeder Schritt auf dem Zettel denselben Wert hat:  node tests/rechnen.test.mjs
import fs from 'node:fs'; import vm from 'node:vm'; import { fileURLToPath } from 'node:url';
const window = { Zeichner: class {}, WELTEN: {} }, ctx = vm.createContext({ window, document: { createElement: () => ({ getContext: () => ({}) }) }, matchMedia: () => ({ matches: false }), console });
for (const f of ['mathe', 'rechnen']) vm.runInContext(fs.readFileSync(fileURLToPath(new URL(`../app/${f}.js`, import.meta.url)), 'utf8'), ctx);
let gut = 0, schlecht = 0; const ok = (b, t) => { if (b) gut++; else if (schlecht++ < 25) console.log('FEHLER', t); };
const zu = (t) => { if (typeof t === 'string') return t.replace(/(\d)\.(?=\d{3}(?!\d))/g, '$1').replace(/,/g, '.').replace(/−/g, '-').replace(/·/g, '*').replace(/:/g, '/').replace(/%/g, '/100'); if (Array.isArray(t)) return t.map(zu).join(''); if (t.bruch) return `((${zu(t.bruch[0])})/(${zu(t.bruch[1])}))`; if (t.wurzel) return `Math.sqrt(${zu(t.wurzel)})`; if (t.hoch) return `${zu(t.hoch[0])}**(${zu(t.hoch[1])})`; return '?'; };
const wert = (t) => { try { return Function('return (' + t.replace(/(^|[(*/+-])\s*-\s*(\d[\d.]*)\*\*/g, '$1 0-$2**') + ')')(); } catch { return NaN; } }, nah = (a, b, e = 1e-9) => Math.abs(a - b) <= e * Math.max(1, Math.abs(a), Math.abs(b));
const F = { '7*8': '56', '24:6': '4', '7x8': '56', '7 mal 8': '56', '17:5': '3,4', 'Wie viel ist 12+30?': '42', '2+3*4': '14', '(2+3)*4': '20', '1/2+1/3': '5/6', '3/4*2/5': '3/10', '1/2:1/4': '2', '6/3': '2', '0,1+0,2': '0,3', '10:3': '10/3', '15% von 80': '12', '15 Prozent von 80': '12', '√49': '7', 'Wurzel aus 2': '≈ 1,41', '√-4': 'nicht lösbar', '5:0': 'nicht lösbar', '23*47': '1081', '-3*-4': '12', '2^10': '1024', '100-30-20': '50', '1.000+250': '1250', '3-5': '−2', '-2^2': '−4', '(-2)^2': '4', '2^-2': '0,25', '999*999': '998.001', '3²+4²': '25', '1/2+0,5': null, '8:2(2+2)': '16', '0*5': '0', '100:8': '12,5', '2 * (3 + (4-1)) =': '12', '1/3+1/3': '2/3', '3/4-1/4': '1/2', '5-1/2': '9/2', '100 + 19%': '119', '80 - 15 %': '68', '8/2*4': '16', '6/3+1': '3', '12:6/3': '6', '0,5+0,25': '0,75', '-3²': '−9' };
for (const [t, e] of Object.entries(F)) { const p = window.rechenPlan(t); ok(p && (e === null || p.zahlen === e), `${t}: ${p && p.zahlen} statt ${e}`); }
for (const t of ['hallo', '24.12.2026', '0800 123', '12', '', '7*', '*7', '(3', 'Warum ist 7 eine Glückszahl', '3x', '0171-2345678', '2026-12-16', '16-12-2026', '0800+5', 'WLAN 5, 6 oder 7', '5 6 7', '-5', '1,2,3']) ok(!(window.Rechnen.plan(t)), `${t} sollte keine Rechenaufgabe sein`);
for (const t of ['3x+5=20', '4x=8', 'y=x^2']) ok(window.rechenPlan(t) && window.rechenPlan(t).zahlen === undefined, `${t} gehört dem Gleichungsrechner`);
let s = 7; const z = (n) => { s = (s * 48271) % 2147483647; return s % n; };
const bau = (t, art) => { if (t === 0 || z(4) === 0) return art === 'dez' ? `${z(30)},${1 + z(9)}` : art === 'bruch' && z(2) ? `${1 + z(9)}/${2 + z(8)}` : String(1 + z(30)); const o = ['+', '-', '*', '+', '-', '*', ':'][z(7)], a = bau(t - 1, art), b = bau(t - 1, art), k = (q) => (/[+\-*:/]/.test(q) && z(3) ? `(${q})` : q); return `${k(a)}${o}${k(b)}`; };
for (let i = 0; i < 6000; i++) {
  const art = ['', 'dez', 'bruch'][i % 3], t = bau(1 + z(3), art); if (!/[+\-*:]/.test(t) || (t.match(/\d+/g) || []).length > 12) continue; if (/[:/]\d+\/|\/\d+[/]/.test(t)) continue;
  const soll = wert(t.replace(/(\d+)\/(\d+)/g, '($1/$2)').replace(/,/g, '.').replace(/:/g, '/')), p = window.rechenPlan(t); if (!p) { ok(false, `${t}: kein Plan`); continue; }
  if (!Number.isFinite(soll)) { ok(p.zahlen === 'nicht lösbar', `${t}: ${p.zahlen}, geht aber nicht`); continue; }
  if (p.zahlen === 'nicht lösbar') { ok(false, `${t}: nicht lösbar statt ${soll}`); continue; }
  for (const [, { schritt: q }] of p.plan.slice(1)) if (q.satz) for (const teil of zu(q.satz).split('=').filter((u) => u.trim())) ok(nah(wert(teil), soll), `${t}: Schritt „${zu(q.satz)}“ ergibt ${wert(teil)} statt ${soll}`);
}
console.log(`${gut} bestanden, ${schlecht} fehlgeschlagen`); process.exit(schlecht ? 1 : 0);
