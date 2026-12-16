/* Reine Rechenaufgaben ohne Buchstaben, sofort und ohne Claude: 7*8, 24:6, (3+4)*2−5, 1/2+1/3, 15 % von 80, √49.
   Rechnet genau mit Brüchen ganzer Zahlen und schreibt den Weg auf den Rechenzettel: Klammer, Hochzahl, Punkt, Strich.
   Hängt sich an window.rechenPlan an; was der Gleichungsrechner kann, bleibt bei ihm. */
(function () {
  'use strict';
  const abs = (a) => (a < 0n ? -a : a), ggt = (a, b) => { a = abs(a); b = abs(b); while (b) [a, b] = [b, a % b]; return a; };
  const R = (z, n = 1n) => { if (n === 0n) throw new Error('null'); if (n < 0n) { z = -z; n = -n; } const g = ggt(z, n) || 1n; return { z: z / g, n: n / g }; };
  const plus = (a, b) => R(a.z * b.n + b.z * a.n, a.n * b.n), minus = (a, b) => plus(a, { z: -b.z, n: b.n }), mal = (a, b) => R(a.z * b.z, a.n * b.n), durch = (a, b) => R(a.z * b.n, a.n * b.z);
  const ganzText = (z) => String(abs(z)).replace(/\B(?=(\d{3})+$)/g, '.').replace(/^(\d)\.(\d{3})$/, '$1$2'), MINUS = '−';
  // höchstens 6 Nachkommastellen, sonst null
  const dezimal = (r) => { let n = r.n, k = 0; while (k < 7 && 10n ** BigInt(k) % n) k++; if (k > 6) return null; const t = String(abs(r.z) * 10n ** BigInt(k) / n).padStart(k + 1, '0'); return ganzText(BigInt(t.slice(0, t.length - k))) + (k ? ',' + t.slice(-k) : ''); };
  const rund = (r, st = 2) => { while (st < 12 && r.z && abs(r.z) * 10n ** BigInt(st) < r.n * 10n && abs(r.z) < r.n) st++; const f = 10n ** BigInt(st), q = (abs(r.z) * f * 2n + r.n) / (r.n * 2n); return (r.z < 0n && q ? MINUS : '') + dezimal(R(q, f)); };
  const WORT = /^(?:was ist|was ergibt|was macht|wieviel ist|wie viel ist|wie viel sind|wie viel macht|wieviel|wie viel|rechne(?: mal)?(?: aus)?|berechne|ausrechnen|bitte|löse|erklär(?:e)?(?: mir)?|das ergebnis von|und)\s*:?\s*/;
  function zerlegen(text) {
    let t = ' ' + text.toLowerCase().replace(/\u00a0/g, ' ') + ' '; t = t.trim(); for (let i = 0; i < 4; i++) t = t.replace(WORT, ''); t = t.replace(/(?:\s*(?:bitte|schritt für schritt|ausrechnen|rechnen|und erkläre? es|mit rechenweg|=|\?|!))+$/g, '').replace(/[=?!\s]+$/, '');
    t = t.replace(/\bgeteilt durch\b|\bgeteilt\b|\bdurch\b/g, ':').replace(/\bmal\b/g, '·').replace(/\bplus\b/g, '+').replace(/\bminus\b/g, '-').replace(/\bhoch\b/g, '^').replace(/\bzum quadrat\b/g, '^2').replace(/\b(?:quadrat)?wurzel(?:\s+(?:aus|von))?\b|\bsqrt\b/g, '√').replace(/\bprozent\b/g, '%').replace(/(\d|\))\s*x\s*(?=[\d(√-])/g, '$1·');
    if (/(^|[^\d.,])0\d/.test(t) || /^\d{4}\s*[-–]\s*\d{1,2}\s*[-–]\s*\d{1,2}$|^\d{1,2}\s*[-–]\s*\d{1,2}\s*[-–]\s*\d{4}$/.test(t)) return null;   // Telefonnummer oder Datum
    const auf = /^(\d[\d.,]*)\s*([+−–-])\s*(\d[\d.,]*)\s*%$/.exec(t); if (auf) return { prozent: [lies(auf[3]), lies(auf[1])], dazu: auf[2] === '+' ? 1 : -1 };
    const p = /^(\d[\d.,]*)\s*%\s*(?:von|aus)\s*(\d[\d.,]*)$/.exec(t); if (p) return { prozent: [lies(p[1]), lies(p[2])] };
    if (!/^[\d\s.,+\-−–*·×⋅:÷/()[\]^²³√]+$/.test(t) || /\d\s+\d{1,2}(?!\d)/.test(t.replace(/(\d)\s(?=\d{3}(?!\d))/g, '$1'))) return null;
    const Z = []; let i = 0, zahlen = 0, op = 0, strich = false, punktOp = false, komma = false; t = t.replace(/(\d)\s(?=\d{3}(?!\d))/g, '$1');
    while (i < t.length) {
      const c = t[i]; let m; if (/\s/.test(c)) { i++; continue; }
      if ((m = /^(?:\d[\d.]*(?:,\d+)?|,\d+)/.exec(t.slice(i)))) { const w = lies(m[0]); if (!w) return null; if (w.n !== 1n) komma = true; Z.push({ w }); zahlen++; i += m[0].length; continue; }
      const o = { '+': '+', '-': MINUS, '−': MINUS, '–': MINUS, '*': '·', '·': '·', '×': '·', '⋅': '·', ':': ':', '÷': ':', '/': '/', '(': '(', ')': ')', '[': '(', ']': ')', '^': '^', '√': '√' }[c];
      if (c === '²' || c === '³') { Z.push({ o: '^' }, { w: R(c === '²' ? 2n : 3n) }); op++; i++; continue; } if (!o) return null; if (!'()'.includes(o)) op++; if (o === '/') strich = true; if (o === ':') punktOp = true; Z.push({ o }); i++;
    }
    if (!zahlen || !op || zahlen > 14) return null; return { Z, dez: komma || punktOp && !strich || !strich };
  }
  function lies(t) { t = t.replace(/[.,]$/, ''); if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(t)) t = t.replace(/\./g, ''); t = t.replace(',', '.'); if (!/^\d*\.?\d+$/.test(t) || t.length > 15) return null; const [a, b = ''] = t.split('.'); return R(BigInt((a || '0') + b), 10n ** BigInt(b.length)); }
  // Baum: {w} Zahl · {o, a, b} · {klammer, a} · {neg, a} · {wurzel, a}
  function baum(Z) {
    let p = 0; const da = () => Z[p] && Z[p].o;
    const atom = () => { const t = Z[p++]; if (!t) throw 0; if (t.w) return { w: t.w }; if (t.o === '(') { const a = summe(); if (da() !== ')') throw 0; p++; return { klammer: true, a }; } if (t.o === '√') { if (da() === MINUS) { p++; return { wurzel: true, a: { w: mal(R(-1n), atom().w || R(0n)) } }; } return { wurzel: true, a: atom() }; } throw 0; };
    const nurEins = Z.filter((t) => t.o && !'()'.includes(t.o)).length === 1, ganz = (t) => t && t.w && t.w.n === 1n;
    const hoch = () => { if (!nurEins && ganz(Z[p]) && Z[p + 1] && Z[p + 1].o === '/' && ganz(Z[p + 2]) && Z[p + 2].w.z && !(Z[p + 3] && Z[p + 3].o === '^')) { const z = Z[p].w.z, n = Z[p + 2].w.z; if (z % n || (Z[p - 1] && Z[p - 1].o === ':')) { p += 3; return { w: R(z, n), als: [z, n] }; } }   // 3/4 ist eine Zahl, keine Aufgabe
      const a = atom(); if (da() !== '^') return a; p++; let b; if (da() === MINUS) { p++; b = { neg: true, a: atom() }; } else b = hoch(); return { o: '^', a, b }; };
    const vz = () => { if (da() === MINUS) { p++; return { neg: true, a: vz() }; } if (da() === '+') { p++; return vz(); } return hoch(); };
    const punkt = () => { let a = vz(); for (;;) { const o = da(); if (o === '·' || o === ':' || o === '/') { p++; a = { o, a, b: vz() }; } else if (o === '(' || o === '√') a = { o: '·', a, b: hoch() }; else return a; } };
    const summe = () => { let a = punkt(); while (da() === '+' || da() === MINUS) { const o = Z[p++].o; a = { o, a, b: punkt() }; } return a; };
    const a = summe(); if (p !== Z.length) throw 0; return a;
  }
  const istZahl = (k) => !!k.w, STUFE = (k) => (k.wurzel ? 3 : k.o === '^' ? 3 : k.o === '+' || k.o === MINUS ? 1 : 2);
  const HOCH = '⁰¹²³⁴⁵⁶⁷⁸⁹';
  function plan(text) {
    const q = zerlegen(text); if (!q) return null; if (q.prozent) return q.prozent[0] && q.prozent[1] ? prozent(text, ...q.prozent, q.dazu) : null; let B; try { B = baum(q.Z); } catch (e) { return null; }
    const dez = q.dez, zahlT = (r) => { const v = r.z < 0n ? MINUS : '', d = r.n === 1n ? ganzText(r.z) : dez ? dezimal(r) : null; return d !== null ? { t: [v + d], k: v + d } : { t: [...(v ? [v] : []), { bruch: [ganzText(r.z), ganzText(r.n)] }], k: `${v}${r.z < 0n ? -r.z : r.z}/${r.n}` }; };
    const zus = (...L) => ({ t: L.flatMap((e) => (typeof e === 'string' ? [e] : e.t)), k: L.map((e) => (typeof e === 'string' ? e : e.k)).join('') });
    // Schreibweise eines Baums; nachher = steht hinter einem Rechenzeichen, dann bekommt eine negative Zahl Klammern
    const zeig = (k, nachher) => {
      if (k.w) { const a = k.als ? { t: [...(k.w.z < 0n ? [MINUS] : []), { bruch: k.als.map(ganzText) }], k: `${k.w.z < 0n ? MINUS : ''}${abs(k.als[0])}/${k.als[1]}` } : zahlT(k.w); return nachher && k.w.z < 0n ? zus('(', a, ')') : a; }
      if (k.klammer) return zus('(', zeig(k.a), ')'); if (k.neg) { const a = zus(MINUS, zeig(k.a, true)); return nachher ? zus('(', a, ')') : a; } if (k.wurzel) { const a = zeig(k.a.klammer ? k.a.a : k.a); return { t: [{ wurzel: a.t }], k: `√(${a.k})` }; }
      if (k.o === '^') { const a = zeig(k.a, true), b = zeig(k.b), f = k.a.w && k.a.w.n !== 1n && !dez && k.a.w.z > 0n ? zus('(', a, ')') : a; return { t: f.t.length === 1 ? [{ hoch: [f.t[0], b.t.length === 1 ? b.t[0] : b.k] }] : [...f.t.slice(0, -1), { hoch: [f.t.at(-1), b.k] }], k: `${f.k}^${/^\d+$/.test(b.k) ? b.k : `(${b.k})`}` }; }
      if (k.o === '/') { const a = zeig(k.a.klammer ? k.a.a : k.a), b = zeig(k.b.klammer ? k.b.a : k.b); return { t: [{ bruch: [a.t.length === 1 ? a.t[0] : a.t, b.t.length === 1 ? b.t[0] : b.t] }], k: `(${a.k})/(${b.k})` }; }
      return zus(zeig(k.a), ` ${k.o} `, zeig(k.b, true));
    };
    const S = [], haengt = [], ERKL = []; let genau = true;
    // Eine Runde: die innerste Klammer mit der stärksten Rechenart, dort alles auf einmal
    const rechneAus = (k) => {
      if (k.neg) return { w: { z: -k.a.w.z, n: k.a.w.n } }; if (k.klammer) return k.a;
      if (k.wurzel) { const w = k.a.klammer ? k.a.a.w : k.a.w; if (w.z < 0n) throw new Error('wurzel'); const s = (x) => { let r = BigInt(Math.floor(Math.sqrt(Number(x)))); while (r * r > x) r--; while ((r + 1n) * (r + 1n) <= x) r++; return r; }, a = s(w.z), b = s(w.n); if (a * a === w.z && b * b === w.n) return { w: R(a, b) }; throw new Error('krumm'); }
      const a = k.a.w, b = k.b.w;
      if (k.o === '+') return { w: plus(a, b) }; if (k.o === MINUS) return { w: minus(a, b) }; if (k.o === '·') return { w: mal(a, b) }; if (k.o === ':' || k.o === '/') return { w: durch(a, b) };
      if (b.n !== 1n || abs(b.z) > 64n) throw new Error('hoch'); if (a.z === 0n && b.z <= 0n) throw new Error(b.z ? 'null' : 'nullnull'); const e = abs(b.z), r = { z: a.z ** e, n: a.n ** e }; if (String(r.z).length > 30) throw new Error('gross'); return { w: b.z < 0n ? R(r.n, r.z) : R(r.z, r.n) };
    };
    const fertigK = (k) => (k.klammer && istZahl(k.a) ? k.a : k);
    const tiefe = (k) => { if (k.w) return 0; const u = Math.max(...[k.a, k.b].filter(Boolean).map(tiefe)); return k.klammer ? (istZahl(k.a) ? 0 : u + 1) : u; };
    const stark = (k, T, t = 0) => { if (k.w) return 0; let m = 0; for (const c of [k.a, k.b]) if (c) m = Math.max(m, stark(c, T, t + (k.klammer ? 1 : 0))); if (!k.klammer && !k.neg && t === T) m = Math.max(m, STUFE(k)); return m; };
    const runde = (k, T, st, t, liste) => {
      if (k.w) return k; const n = { ...k }; for (const c of ['a', 'b']) if (n[c]) n[c] = runde(n[c], T, st, t + (k.klammer ? 1 : 0), liste);
      if (n.klammer) return fertigK(n); if (n.neg) { if (!istZahl(n.a)) return n; const e = rechneAus(n); if (!istZahl(k.a)) liste.push(`mit dem Minus davor ${sprich(e)}`); return e; } if (n.klammer || t !== T) return n;
      const bereit = [n.a, n.b].filter(Boolean).every((c) => istZahl(c) || c.klammer && istZahl(c.a)); if (!bereit || STUFE(n) !== st) return n; for (const c of ['a', 'b']) if (n[c]) n[c] = fertigK(n[c]);
      const e = rechneAus(n); liste.push(`${sprich(n.a)}${n.b ? ` ${WO[n.o]} ${sprich(n.b)}` : ''}`.replace(/^/, n.wurzel ? 'Wurzel aus ' : '') + ` ist ${sprich(e)}`); return e;
    };
    const WO = { '+': 'plus', [MINUS]: 'minus', '·': 'mal', ':': 'geteilt durch', '/': 'geteilt durch', '^': 'hoch' }, sprich = (k) => { const w = k.w || k.a.w, d = w.n === 1n || dez ? dezimal(w) : null; return (w.z < 0n ? 'minus ' : '') + (d || `${ganzText(w.z)}/${ganzText(w.n)}`); };
    const start = zeig(B), anfang = B; let i = 0;
    const NAME = { 3: 'Hochzahlen und Wurzeln', 2: 'Punkt vor Strich', 1: 'Plus und Minus' };
    try {
      if (B.neg && istZahl(B.a)) return null;
      while (!istZahl(B)) {
        if (++i > 14) return null; if (B.klammer) { B = B.a; continue; } if (B.neg && istZahl(B.a)) { B = rechneAus(B); continue; }
        const inKl = (() => { const tief = (k, t) => { if (k.w) return -1; let m = !k.klammer && !k.neg ? t : -1; for (const c of [k.a, k.b]) if (c) m = Math.max(m, tief(c, t + (k.klammer ? 1 : 0))); return m; }; return tief(B, 0); })(), st = stark(B, inKl), liste = [];
        // Brüche mit verschiedenen Nennern erst gleichnamig machen
        if (st === 1 && !dez) { const N = []; const sam = (k, t) => { if (!k || k.w) return; if (!k.klammer && STUFE(k) === 1 && !k.neg && t === inKl) for (const c of [k.a, k.b]) if (c.w) N.push(c); sam(k.a, t + (k.klammer ? 1 : 0)); sam(k.b, t + (k.klammer ? 1 : 0)); }; sam(B, 0); const H = N.reduce((h, c) => h * c.w.n / ggt(h, c.w.n), 1n); if (N.length > 1 && H > 1n && N.some((c) => c.w.n !== H)) { for (const c of N) c.als = [c.w.z * (H / c.w.n), H]; const z = zeig(B); S.push({ name: 'Gleicher Nenner', info: `Brüche kann man erst addieren oder abziehen, wenn unten dieselbe Zahl steht. Hier passt ${ganzText(H)}.`, z }); } }
        const vor = zeig(B).k; B = runde(B, inKl, st, 0, liste); if (zeig(B).k === vor && !liste.length) return null;
        const satz = liste.slice(0, 3).join(', ') + (liste.length > 3 ? ' und so weiter' : ''); S.push({ name: inKl > 0 ? 'Klammer zuerst' : NAME[st] && (st !== 2 || S.length || !istZahl(B)) ? NAME[st] : 'Ausrechnen', info: satz ? satz[0].toUpperCase() + satz.slice(1) + '.' : '', z: zeig(B) });
      }
    } catch (e) {
      const m = { null: ['Geht nicht', 'Durch 0 kann man nicht teilen. Keine Zahl ergibt mal 0 wieder etwas anderes als 0.', 'nicht lösbar'], wurzel: ['Geht nicht', 'Aus einer negativen Zahl gibt es hier keine Wurzel: Plus mal plus und minus mal minus ergeben beide plus.', 'nicht lösbar'] }[e.message];
      if (m) S.push({ name: m[0], info: m[1], wort: m[2] }); else if (e.message === 'krumm' && anfang.wurzel) { const w = (anfang.a.klammer ? anfang.a.a : anfang.a).w; if (!w) return null; const v = Math.sqrt(Number(w.z) / Number(w.n)), f = Math.floor(v); genau = false; S.push({ name: 'Einschachteln', info: `${f} mal ${f} ist ${f * f}, ${f + 1} mal ${f + 1} ist ${(f + 1) ** 2}. Die Wurzel liegt also dazwischen. Sie hat unendlich viele Stellen und wird gerundet.`, rund: v.toFixed(2).replace('.', ',') }); } else return null;
    }
    const schritte = [], letzter = S.at(-1), e = B.w; let zusatz = '';
    if (e && e.n !== 1n) { if (!dez || dezimal(e) === null) { const d = dezimal(e); zusatz = d && d.length < 7 && !dez ? '' : d && d.length < 9 ? ` Als Kommazahl: ${e.z < 0n ? MINUS : ''}${d}.` : ` Gerundet: ${rund(e)}.`; } }
    const rest = anfang.o === ':' && istZahl(anfang.a) && istZahl(anfang.b) && anfang.a.w.n === 1n && anfang.b.w.n === 1n && anfang.a.w.z >= 0n && anfang.b.w.z > 0n && anfang.a.w.z % anfang.b.w.z ? ` Mit Rest: ${ganzText(anfang.a.w.z / anfang.b.w.z)} Rest ${ganzText(anfang.a.w.z % anfang.b.w.z)}.` : '';
    // Kleines Einmaleins als Punktefeld, große Malaufgaben zerlegt
    const ein = anfang.o === '·' && istZahl(anfang.a) && istZahl(anfang.b) && anfang.a.w.n === 1n && anfang.b.w.n === 1n && anfang.a.w.z > 0n && anfang.b.w.z > 0n ? [anfang.a.w.z, anfang.b.w.z] : null;
    if (ein && ein[0] <= 10n && ein[1] <= 10n) { const [a, b] = ein.map(Number), malt = []; for (let y = 0; y < a; y++) for (let x = 0; x < b; x++) malt.push({ punkt: [x, a - 1 - y], ton: y % 2 ? 2 : 0 }); if (malt.length > 1) schritte.push({ name: 'Als Punkte', info: `${a} ${a === 1 ? 'Reihe' : 'Reihen'} mit je ${b} ${b === 1 ? 'Punkt' : 'Punkten'}.`, malt }); }
    schritte.push({ name: 'Aufgabe', info: S.length > 1 ? 'Die Reihenfolge: erst Klammern, dann Hochzahlen, dann mal und geteilt, zuletzt plus und minus.' : 'Das wollen wir ausrechnen.', satz: start.t });
    const gross2 = ein && ein[0] > 10n && ein[1] > 10n && ein[0] < 10000n && ein[1] < 10000n;
    if (gross2) { const [a, b] = ein[0] >= ein[1] ? ein : [ein[1], ein[0]], T = [...String(b)].map((c, j, A) => BigInt(c) * 10n ** BigInt(A.length - 1 - j)).filter((v) => v); if (T.length > 1) { const mitte = T.map((v) => `${ganzText(a)} · ${ganzText(v)}`).join(' + '), werte = T.map((v) => ganzText(a * v)).join(' + '); schritte.push({ name: 'Zerlegen', info: `Wir zerlegen ${ganzText(b)} in ${T.map(ganzText).join(' + ')} und rechnen jeden Teil einzeln.`, satz: ['= ', mitte] }, { name: 'Teile ausrechnen', info: T.map((v) => `${ganzText(a)} mal ${ganzText(v)} ist ${ganzText(a * v)}`).join(', ') + '.', satz: ['= ', werte] }); } }
    for (const s of S.slice(0, -1)) schritte.push({ name: s.name, info: s.info, satz: ['= ', ...s.z.t] });
    if (letzter.wort) schritte.push({ name: letzter.name, info: letzter.info, satz: [letzter.wort], gross: true }); else if (letzter.rund) schritte.push({ name: letzter.name, info: letzter.info, satz: [...start.t, '≈', letzter.rund], gross: true });
    else { const d0 = e.n !== 1n && !dez ? dezimal(e) : null, komma = d0 && d0.length < 7 ? (e.z < 0n ? MINUS : '') + d0 : ''; const kurz = start.k.length <= 14 && !/\//.test(start.k); schritte.push({ name: S.length > 1 || gross2 ? 'Ergebnis' : 'Ausrechnen', info: (letzter.info + rest + zusatz).trim(), satz: [...(kurz ? [...start.t, '='] : ['= ']), ...zahlT(e).t, ...(komma ? [' = ', komma] : [])], gross: true }); }
    const erg = letzter.wort || (letzter.rund ? '≈ ' + letzter.rund : zahlT(e).k); return fertig(text, schritte, erg, start.k);
  }
  function prozent(text, p, g, dazu) {
    const eins = durch(g, R(100n)), w = mal(eins, p), T = (r) => { const d = dezimal(r); return d === null ? rund(r, 4) : d; };
    return fertig(text, [
      { name: 'Aufgabe', info: `Das Ganze, also ${T(g)}, sind 100 %.`, satz: [`100 % sind ${T(g)}`] }, { name: 'Erst 1 %', info: `1 % ist ein Hundertstel: ${T(g)} geteilt durch 100.`, satz: ['1 % sind ', { bruch: [T(g), '100'] }, ` = ${T(eins)}`] },
      { name: dazu ? 'Der Anteil' : 'Ergebnis', info: `${T(p)} % sind ${T(p)}-mal so viel: ${T(p)} mal ${T(eins)}.`, satz: [`${T(p)} % sind ${T(w)}`], gross: !dazu },
      ...(dazu ? [{ name: 'Ergebnis', info: dazu > 0 ? 'Der Anteil kommt zum Ganzen dazu.' : 'Der Anteil geht vom Ganzen weg.', satz: [`${T(g)} ${dazu > 0 ? '+' : MINUS} ${T(w)} = ${T(dazu > 0 ? plus(g, w) : minus(g, w))}`], gross: true }] : [])], T(dazu ? (dazu > 0 ? plus(g, w) : minus(g, w)) : w), dazu ? `${T(g)} ${dazu > 0 ? '+' : MINUS} ${T(p)} %` : `${T(p)} % von ${T(g)}`);
  }
  function fertig(text, schritte, ergebnis, aufgabe) {
    const n = schritte.length; return { id: 'f:' + text.trim(), welt: 'galaxie', frage: text.trim(), worte: [], rechnung: true, zahlen: ergebnis,
      plan: [[10, { kopf: { art: 'zettel', titel: 'Aufgabe: ausrechnen', mass: n < 6 ? 1.4 : 1.15 } }], ...schritte.map((s) => [10, { schritt: s }])],
      mehr: { text: 'Reihenfolge beim Rechnen: Klammern, Hochzahlen und Wurzeln, mal und geteilt, plus und minus. Gleich starke Rechenarten gehen von links nach rechts.', kopf: 'Ergebnis', werte: [[aufgabe.replace(/\*/g, '·'), ergebnis]] } };
  }
  const gleichung = window.rechenPlan;
  // Gleichungen mit einem anderen Buchstaben: 5y + 10 = 0, 2a − 4 = 10. Gerechnet wird mit x, geschrieben mit dem Buchstaben aus der Aufgabe
  function anders(text) {
    if (!gleichung || !window.Zettel || !text.includes('=')) return null; const einzeln = /(?<![a-zäöüß])[a-zäöüß](?![a-zäöüß])/gi, B = new Set((text.match(einzeln) || []).map((c) => c.toLowerCase())); if (B.size !== 1) return null;
    const v = [...B][0]; if (/[xeäöüß]/.test(v) || /^\s*[a-z]\s*(?:\(.*\))?\s*=[^=]*$/i.test(text) && !/[a-z].*=.*[a-z]/i.test(text)) return null; const p = gleichung(text.replace(einzeln, 'x')), q = p && window.Zettel.ausPlan(p); if (!q) return null;
    const um = (o) => (typeof o === 'string' ? o.replace(/(?<![a-zäöüß])x(?![a-zäöüß])/g, v) : Array.isArray(o) ? o.map(um) : o && typeof o === 'object' ? Object.fromEntries(Object.entries(o).map(([k, w]) => [k, um(w)])) : o);
    return { id: 'f:' + text.trim(), welt: q.welt, frage: text.trim(), worte: [], rechnung: true, plan: um(q.plan), mehr: um(q.mehr) };
  }
  window.rechenPlan = (t) => { if (typeof t !== 'string' || t.length > 160) return gleichung ? gleichung(t) : null; const e = t.includes('[') ? t.replace(/\[/g, '(').replace(/\]/g, ')') : t; return (gleichung && (gleichung(t) || (e !== t && gleichung(e)))) || anders(e) || plan(t); };
  window.Rechnen = { plan };
})();
