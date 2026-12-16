/* Nachrechnen: Jede Formelzeile von Claude wird auf dem Handy geprüft, bevor sie gezeichnet wird.
   1. Reine Zahlen: Stimmt "2,4² = 1,8 · 3,2"?  2. Buchstaben: Sagen gesetzte Formel und Klartext dasselbe?
   Nur was sich ganz lesen lässt, wird beurteilt. Alles andere gilt als unbekannt und bleibt stehen. */
(() => {
  'use strict';
  const HOCH = '⁰¹²³⁴⁵⁶⁷⁸⁹', TIEF = '₀₁₂₃₄₅₆₇₈₉', PRODUKT = /^(?:[abc]{2,3}|xy|[abcm]x|[abcm]y|pq|gh|rh|pi)$/;
  // gesetzte Formel als eine Zeile schreiben
  const zeile = (k) => {
    if (typeof k === 'string') return k; if (Array.isArray(k)) return k.map(zeile).join(' '); if (!k) return '';
    if (k.t !== undefined) return zeile(k.t); if (k.bruch) return `((${zeile(k.bruch[0])})/(${zeile(k.bruch[1])}))`; if (k.hoch) return `(${zeile(k.hoch[0])})^(${zeile(k.hoch[1])})`; if (k.wurzel !== undefined) return `√(${zeile(k.wurzel)})`; if (k.klammer !== undefined) return `(${zeile(k.klammer)})`; return '§';
  };
  // eine Seite rechnen: namen sammelt die Buchstaben
  function lesen(text, namen) {
    const s = text.replace(/ /g, ' ').replace(/(\d)\.(?=\d{3}(?!\d))/g, '$1').replace(/(\d) (?=\d{3}(?!\d))/g, '$1').replace(/(\d),(?=\d)/g, '$1.').replace(/\bmal\b/g, '*'), Z = []; let i = 0;
    while (i < s.length) {
      const r = s.slice(i), c = s[i]; let m; if (c === ' ') { i++; continue; }
      if ((m = /^\d+(?:\.\d+)?/.exec(r))) { if (Z.length && Z[Z.length - 1].a === 'z') return null; Z.push({ a: 'z', w: +m[0] }); i += m[0].length; continue; }
      if ((m = /^[a-zäöüß]{2,}/i.exec(r))) { if (!PRODUKT.test(m[0])) return null; if (m[0] === 'pi') Z.push({ a: 'z', w: Math.PI }); else for (const b of m[0]) Z.push({ a: 'v', n: b }); i += m[0].length; continue; }
      if (c === 'π') { Z.push({ a: 'z', w: Math.PI }); i++; continue; }
      if ((m = /^[a-zA-Zα-ωΔ]['′]?[₀-₉]*/.exec(r))) { Z.push({ a: 'v', n: m[0] }); i += m[0].length; continue; }
      if ((m = /^[⁰¹²³⁴-⁹]+/.exec(r))) { Z.push({ a: '^' }, { a: 'z', w: +[...m[0]].map((q) => HOCH.indexOf(q)).join('') }); i += m[0].length; continue; }
      const o = { '+': '+', '-': '-', '−': '-', '–': '-', '±': '+', '·': '*', '⋅': '*', '×': '*', '*': '*', '/': '/', ':': '/', '÷': '/', '(': '(', ')': ')', '[': '(', ']': ')', '^': '^', '√': 'w', '%': '%', '°': '' }[c]; if (o === undefined) return null; if (o) Z.push({ a: o }); i++;
    } void TIEF;
    let p = 0; const da = () => Z[p] && Z[p].a, start = (a) => a === 'z' || a === 'v' || a === '(' || a === 'w';
    const atom = () => { const t = Z[p++]; if (!t) throw 0; let f; if (t.a === 'z') f = () => t.w; else if (t.a === 'v') { if (!namen.includes(t.n)) namen.push(t.n); f = (w) => w[t.n]; } else if (t.a === '(') { f = summe(); if (!Z[p] || Z[p++].a !== ')') throw 0; } else if (t.a === 'w') { const g = potenz(); return (w) => Math.sqrt(g(w)); } else if (t.a === '-') { const g = potenz(); return (w) => -g(w); } else if (t.a === '+') return potenz(); else throw 0; while (da() === '%') { p++; const g = f; f = (w) => g(w) / 100; } return f; };
    const potenz = () => { const a = atom(); if (da() !== '^') return a; p++; const b = potenz(); return (w) => Math.pow(a(w), b(w)); };
    const nah = () => { let a = potenz(); while (start(da())) { const l = a, r = potenz(); a = (w) => l(w) * r(w); } return a; };   // 2a bindet stärker als /
    const punkt = () => { let a = nah(); while (da() === '*' || da() === '/') { const o = Z[p++].a, l = a, r = nah(); a = o === '*' ? (w) => l(w) * r(w) : (w) => l(w) / r(w); } return a; };
    const summe = () => { let a = punkt(); while (da() === '+' || da() === '-') { const o = Z[p++].a, l = a, r = punkt(); a = o === '+' ? (w) => l(w) + r(w) : (w) => l(w) - r(w); } return a; };
    try { const f = summe(); return p === Z.length ? f : null; } catch (e) { return null; }
  }
  const seiten = (t) => { const z = [], T = t.split(/([=≈])/); for (let i = 0; i < T.length; i += 2) z.push([T[i], i ? T[i - 1] : '=']); return z; };
  const gleich = (a, b, t) => Math.abs(a - b) <= t * Math.max(Math.abs(a), Math.abs(b), 1e-9);
  // 'gut', 'falsch' (Zahlen stimmen nicht), 'anders' (Satz und Klartext widersprechen sich) oder '' (nicht beurteilbar)
  function pruefen(satz, klar) {
    let t = zeile(satz); const E = new Set([...t.matchAll(/[\d)]\s*(mm|cm|dm|km|kg|€|Euro)(?![a-zäöü])/g)].map((m) => m[1])); if (E.size > 1 || (E.size && t.includes('%'))) return '';   // Dreisatz: „15 % = 12 €“ ist eine Zuordnung
    if (E.size) { const e = new RegExp(`\\s*(?:${[...E][0]})(?![a-zäöü])[²³]?`, 'g'); t = t.replace(e, ''); klar = (klar || '').replace(e, ''); }
    if (t.length > 400 || /[<>≤≥≠→⇒|,;]\s|[|→⇒<>≤≥≠]/.test(t)) return ''; const S = seiten(t); let gut = '';
    const namen = [], F = S.map(([q]) => lesen(q, namen)); if (!namen.length && F.length > 1 && F.every(Boolean)) { const W = F.map((f) => f({})); if (W.every(Number.isFinite)) { for (let i = 1; i < W.length; i++) if (!gleich(W[i - 1], W[i], S[i][1] === '≈' ? .035 : .012) && Math.abs(W[i - 1] - W[i]) > .06) return 'falsch'; gut = 'gut'; } }
    if (klar && /[=≈]/.test(klar) && !/[|→⇒<>≤≥≠;]/.test(klar)) {
      const n2 = [], K = seiten(klar).map(([q]) => lesen(q, n2)); if (K.length === F.length && F.every(Boolean) && K.every(Boolean) && namen.length === n2.length && namen.every((n) => n2.includes(n))) {
        let fest = 0; for (const z of [1.37, 2.11, 3.73]) { const w = Object.fromEntries(namen.map((n, i) => [n, z * (1 + ((i * 37 + n.charCodeAt(0) * 13) % 29) / 23)])); for (let i = 0; i < F.length; i++) { const a = F[i](w), b = K[i](w); if (!Number.isFinite(a) || !Number.isFinite(b)) continue; if (!gleich(a, b, .004)) return 'anders'; fest++; } } if (fest) gut = 'gut'; }
    }
    return gut;
  }
  window.Nachrechnen = { pruefen, zeile, lesen };
})();
