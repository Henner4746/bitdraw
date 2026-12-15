/* Nur für die Web-Fassung: macht aus den gespeicherten Antworten fertige Beispiele und sagt ehrlich, was hier nicht geht. */
(() => {
  'use strict';
  const $ = (q) => document.querySelector(q), A = window.ANTWORTEN, KURZ = { kopf: 250, satz: 150, zeile: 420, formel: 650 };
  const neu = window.PROBEN.map((p) => {
    const st = {}, plan = p.roh.split('\n').map((z) => KI.pruefen(z, st)).filter(Boolean).map((z) => [KURZ[Object.keys(z)[0]] || 300, z]);
    const mehr = st.mehr || {}; return { id: 'k:' + p.id, folge: true, frage: p.frage, worte: p.worte, welt: st.welt, plan, roh: p.roh, mehr: { ...mehr, text: (st.rest || '') + (mehr.text || 'Dazu gibt es nichts weiter.') }, dokument: st.dokument || null };
  });
  neu.forEach((a, i) => { a.weiter = neu[(i + 1) % neu.length].id; });   // Eine Antwort führt zur nächsten
  A.push(...neu);

  const knopf = (a) => { const b = document.createElement('button'), s = document.createElement('span'); b.className = 'alt'; s.textContent = a.frage; b.append(s); b.onclick = () => window.APP.fragen(a); return b; };
  const absatz = (t) => { const p = document.createElement('p'); p.textContent = t; return p; };
  function liste(titel, text) {
    $('#blatt-titel').textContent = titel; $('#blatt-text').replaceChildren(absatz(text), ...A.filter((a) => !a.folge || a.id.startsWith('k:')).map(knopf));
    $('#blatt').hidden = false; $('.inhalt').scrollTop = 0; $('.inhalt').focus({ preventScroll: true });
  }
  // Vor der App prüfen, ob es zu der Frage etwas gibt
  $('#eingabe').addEventListener('submit', (e) => {
    const t = $('#feld').value.trim(), q = t.toLowerCase(); if (!t || window.rechenPlan(t) || A.some((a) => [a.frage.toLowerCase(), ...a.worte].some((w) => q.includes(w)))) return;
    e.preventDefault(); e.stopImmediatePropagation(); $('#feld').blur(); liste('Eigene Fragen gehen nur in der App', 'Hier im Browser laufen gespeicherte Antworten und Mathe, zum Beispiel 3x + 5 = 20. Probier eine davon:');
  }, true);
  addEventListener('load', () => {
    const p = $('#ohne'), b = p.querySelector('button'); p.firstChild.textContent = 'Vorschau im Browser. '; b.textContent = 'Alle Beispiele zeigen'; b.onclick = () => liste('Alle Beispiele', 'Die ersten sechs sind von Hand gestaltet, die anderen hat Claude gezeichnet.');
  });
})();
