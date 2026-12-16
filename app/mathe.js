/* Mathe. Vier Teile in einer Datei:
   1 Rechnen   – Text verstehen, exakt mit Brüchen rechnen, Lösungen suchen (kein eval)
   2 Rechenweg – aus einer Gleichung werden Zeilen wie im Schulheft
   3 Satz      – Formeln aus Teilchen, Zeilen verwandeln sich ineinander
   4 Zeichnen  – Figuren, Funktionsgraphen und der fertige Bauplan
   Nach außen: window.rechenPlan(text) und window.MATHE (für Tests). */
(() => {
  'use strict';

  // ==================== 1 Rechnen ====================
  // ---------- Brüche, exakt ----------
  const ZU_GROSS = 10n ** 40n;
  const ggt = (a, b) => { a = a < 0n ? -a : a; b = b < 0n ? -b : b; while (b) [a, b] = [b, a % b]; return a; };
  const bruch = (z, n = 1n) => { if (n === 0n) throw new Error('durch null'); if (n < 0n) { z = -z; n = -n; } const g = ggt(z, n) || 1n; z /= g; n /= g; if (z > ZU_GROSS || -z > ZU_GROSS || n > ZU_GROSS) throw new Error('zu groß'); return { z, n }; };
  const NULL = bruch(0n), EINS = bruch(1n);
  const bp = (a, b) => bruch(a.z * b.n + b.z * a.n, a.n * b.n), bneg = (a) => ({ z: -a.z, n: a.n }), bm = (a, b) => bp(a, bneg(b)), bx = (a, b) => bruch(a.z * b.z, a.n * b.n), bd = (a, b) => bruch(a.z * b.n, a.n * b.z);
  const istNull = (a) => a.z === 0n, gleich = (a, b) => a.z === b.z && a.n === b.n, ganz = (a) => a.n === 1n, wert = (a) => Number(a.z) / Number(a.n);
  const isqrt = (n) => { if (n < 2n) return n; let x = BigInt(Math.floor(Math.sqrt(Number(n)))); while (x * x > n) x--; while ((x + 1n) * (x + 1n) <= n) x++; return x; };
  const bwurzel = (a) => { if (a.z < 0n) return null; const z = isqrt(a.z), n = isqrt(a.n); return z * z === a.z && n * n === a.n ? bruch(z, n) : null; };
  const bhoch = (a, n) => { if (n < 0) return bd(EINS, bhoch(a, -n)); let r = EINS; for (let i = 0; i < n; i++) r = bx(r, a); return r; };

  // ---------- Polynome: Liste der Vorfaktoren, Index = Hochzahl ----------
  const kurz = (p) => { const q = p.slice(); while (q.length && istNull(q[q.length - 1])) q.pop(); return q; };
  const grad = (p) => p.length - 1;   // Nullpolynom: −1
  const ko = (p, i) => p[i] || NULL;
  const padd = (p, q) => kurz(Array.from({ length: Math.max(p.length, q.length) }, (_, i) => bp(ko(p, i), ko(q, i))));
  const pskal = (p, k) => kurz(p.map((c) => bx(c, k))), pminus = (p, q) => padd(p, pskal(q, bruch(-1n)));
  const pmal = (p, q) => { if (!p.length || !q.length) return []; if (p.length + q.length > 26) throw new Error('zu groß'); const r = Array(p.length + q.length - 1).fill(NULL); p.forEach((a, i) => q.forEach((b, j) => { r[i + j] = bp(r[i + j], bx(a, b)); })); return kurz(r); };
  const pteil = (p, q) => { let r = p.slice(); const e = []; while (r.length >= q.length) { const k = bd(r[r.length - 1], q[q.length - 1]), s = r.length - q.length; e[s] = k; r = kurz(pminus(r, [...Array(s).fill(NULL), ...q.map((c) => bx(c, k))]).slice(0, r.length - 1)); } return [kurz(Array.from(e, (c) => c || NULL)), r]; };
  const normiert = (p) => (p.length ? pskal(p, bd(EINS, p[p.length - 1])) : p);
  const pggt = (p, q) => { while (q.length) [p, q] = [q, pteil(p, q)[1]]; return normiert(p); };
  const pwert = (p, x) => p.reduceRight((s, c) => s * x + wert(c), 0), pwertB = (p, x) => p.reduceRight((s, c) => bp(bx(s, x), c), NULL);
  const pabl = (p) => kurz(p.slice(1).map((c, i) => bx(c, bruch(BigInt(i + 1)))));
  // Alle reellen Nullstellen eines Polynoms, vollständig: zwischen zwei Extremstellen liegt höchstens eine
  function nullstellenP(p) {
    if (grad(p) < 1) return [];
    p = pteil(p, pggt(p, pabl(p)))[0];   // mehrfache Nullstellen nur einmal
    const exakt = rationale(p), rest = exakt.reduce((q, r) => pteil(q, [bneg(r), EINS])[0], p), X = exakt.map((b) => ({ x: wert(b), b }));
    if (grad(rest) === 2) { const [c, b, a] = rest.map(wert), D = bm(bx(rest[1], rest[1]), bx(bruch(4n), bx(rest[2], rest[0]))); if (D.z > 0n) { const q = -.5 * (b + (b < 0 ? -1 : 1) * Math.sqrt(wert(D))); X.push({ x: q / a }, { x: c / q }); } }
    else if (grad(rest) > 2) {
      const f = (x) => pwert(rest, x), M = 1 + Math.max(...rest.slice(0, -1).map((c) => Math.abs(wert(bd(c, rest[rest.length - 1]))))), S = [-M, ...nullstellenP(pabl(rest)).map((q) => q.x), M];
      for (let i = 0; i < S.length - 1; i++) if (f(S[i]) * f(S[i + 1]) < 0) X.push({ x: halbieren(f, S[i], S[i + 1]) });
    }
    return X.sort((a, b) => a.x - b.x);
  }
  function rationale(p) {
    const R = []; let q = kurz(p); if (q.length > 1 && istNull(q[0])) { R.push(NULL); while (istNull(q[0])) q = q.slice(1); }
    const k = q.reduce((s, c) => s * c.n / ggt(s, c.n), 1n), G = q.map((c) => c.z * (k / c.n)), teiler = (n) => { n = n < 0n ? -n : n; const t = []; if (n > 10n ** 10n) return t; for (let i = 1n; i * i <= n && i < 20000n; i++) if (n % i === 0n) t.push(i, n / i); return t; };
    if (q.length < 2) return R; const Z = teiler(G[0]), N = teiler(G[G.length - 1]); if (Z.length * N.length > 4000) return R;
    const da = new Set(); for (const z of Z) for (const n of N) for (const v of [1n, -1n]) { const r = bruch(z * v, n), s = r.z + '/' + r.n; if (da.has(s)) continue; da.add(s); if (istNull(pwertB(q, r))) R.push(r); }
    return R;
  }
  function halbieren(f, a, b) { const s = Math.sign(f(a)); for (let i = 0; i < 200; i++) { const m = (a + b) / 2; if (m === a || m === b) break; const v = f(m); if (v === 0) return m; if (Math.sign(v) === s) a = m; else b = m; } return (a + b) / 2; }

  // ---------- Text in Zeichen zerlegen ----------
  const FN = { sin: Math.sin, cos: Math.cos, tan: Math.tan, sqrt: Math.sqrt, abs: Math.abs, ln: Math.log, log: Math.log10, exp: Math.exp };
  const NAMEN = { wurzel: 'sqrt', sqrt: 'sqrt', sin: 'sin', cos: 'cos', tan: 'tan', abs: 'abs', exp: 'exp', log: 'log', lg: 'log', ln: 'ln' };
  const REDE = { plus: '+', minus: '-', mal: '*', durch: '/', gleich: '=', hoch: '^' };
  const HEIKEL = new Set(['prozent', 'grad', 'tausend', 'hundert', 'million', 'millionen', 'milliarden', 'mio', 'mod', 'modulo', 'rest', 'fakultät', 'größer', 'kleiner', 'ungleich', 'strich']);
  const HOCHZAHL = '⁰¹²³⁴⁵⁶⁷⁸⁹';
  // Arten: zahl, x, konst, fn, op | def (f(x)= oder y=) | wort | punkt (harmlos) | halt (macht das Nachbarstück unbrauchbar)
  function zerlegen(text) {
    let t = text.replace(/^\s*(?:(?:aufgabe|nr\.?|nummer|übung)\s*)?(?:\d+\s*[a-h]?|[a-h])\s*(?:[).:]\s+|\)\s*)/i, '');
    t = t.replace(/ist\s+gleich|ergibt/gi, '=').replace(/geteilt\s+durch/gi, '/').replace(/(?:hoch\s+(?:2|zwei)|zum\s+quadrat)(?![\wäöüß])/gi, '^2').replace(/wurzel\s+(?:aus|von)\s+/gi, 'wurzel ');
    const T = []; let i = 0, luecke = false; const neu = (art, v) => { T.push({ art, v, vor: luecke || !T.length }); luecke = false; };
    while (i < t.length) {
      const r = t.slice(i), c = t[i], zuvor = T[T.length - 1], links = i ? t[i - 1] : ' '; let m;
      if ((m = /^\s+/.exec(r))) { luecke = true; i += m[0].length; continue; }
      if ((m = /^\d+(?:[.,]\d+)*/.exec(r))) {
        const z = m[0]; i += z.length; let s = null, dez = false;
        if (/^[1-9]\d{0,2}(?:\.\d{3})+(?:,\d+)?$/.test(z)) { s = z.replace(/\./g, '').replace(',', '.'); dez = z.includes(','); } else if (/^\d+(?:[.,]\d+)?$/.test(z)) { s = z.replace(',', '.'); dez = /[.,]/.test(z); }
        if (!s || s.length > 14) { neu('halt', z); continue; }
        const [g, n = ''] = s.split('.'); neu('zahl', { b: bruch(BigInt(g + n), 10n ** BigInt(n.length)), dez, s: g.replace(/^0+(?=\d)/, '') + (n ? ',' + n : '') }); continue;
      }
      if ((m = /^[.,](\d+)/.exec(r))) { i += m[0].length; if (/[\s(+\-*/=−·]/.test(links) && c === '.') neu('zahl', { b: bruch(BigInt(m[1]), 10n ** BigInt(m[1].length)), dez: true, s: '0,' + m[1] }); else neu('halt', m[0]); continue; }
      if ((m = /^[½¼¾]/.exec(r))) { i++; if (zuvor && zuvor.art === 'zahl' && !luecke) neu('halt', c); else { const [a, b] = { '½': [1, 2], '¼': [1, 4], '¾': [3, 4] }[c]; neu('op', '('); neu('zahl', ganzeZahl(a)); neu('op', '/'); neu('zahl', ganzeZahl(b)); neu('op', ')'); } continue; }
      if ((m = /^⁻?[⁰¹²³⁴⁵⁶⁷⁸⁹]+/.exec(r))) { i += m[0].length; const n = [...m[0].replace('⁻', '')].map((q) => HOCHZAHL.indexOf(q)).join(''); neu('op', '^'); if (m[0][0] === '⁻') { neu('op', '('); neu('op', '-'); } neu('zahl', ganzeZahl(+n)); if (m[0][0] === '⁻') neu('op', ')'); continue; }
      if (!/[a-zäöüß]/i.test(links) && (m = /^[a-z]\s*\(\s*x\s*\)\s*=/i.exec(r)) && !/^x/i.test(r)) { i += m[0].length; neu('def', m[0]); continue; }
      if (!/[a-zäöüß\d]/i.test(links) && (m = /^y\s*=/i.exec(r))) { i += m[0].length; neu('def', 'y'); continue; }
      if ((m = /^[a-zäöüßéè]+|^π/i.exec(r))) {
        const w = m[0].toLowerCase(), nah = t[i + m[0].length] || ' '; i += m[0].length;
        const ab = /^(wurzel|sqrt|sin|cos|tan|abs|exp|log|lg|ln)?(pi|x|e)?$/.exec(w);
        if (w === 'π' || w === 'pi') neu('konst', 'π');
        else if (w === 'pix') { neu('konst', 'π'); neu('x'); }
        else if (w === 'e' && (nah === '^' || (zuvor && (zuvor.art === 'zahl' || (zuvor.art === 'op' && zuvor.v !== ')'))))) neu('konst', 'e');
        else if (ab && w !== 'e') { if (ab[1]) neu('fn', NAMEN[ab[1]]); if (ab[2]) { ab[2] === 'x' ? neu('x') : neu('konst', ab[2] === 'pi' ? 'π' : 'e'); } }
        else if (REDE[w]) neu('rede', REDE[w]);
        else neu(HEIKEL.has(w) ? 'halt' : 'wort', w);
        continue;
      }
      i++; const rechts = t[i] || ' ';
      if (c === ':') { if (/\s/.test(links) !== /\s/.test(rechts) || !/[\dx)\s]/i.test(links)) neu('punkt', c); else neu('op', '/'); }
      else if ('+-*/^()=|'.includes(c)) neu('op', c);
      else if ('−–'.includes(c)) neu('op', '-');
      else if ('·×∙⋅•'.includes(c)) neu('op', '*');
      else if (c === '÷') neu('op', '/');
      else if (c === '√') neu('fn', 'sqrt');
      else if (c === '!') neu(!t.slice(i).trim() || /^\s+[a-zäöü]{2}/i.test(t.slice(i)) ? 'punkt' : 'halt', c);
      else if ('.,;?„“”"«»—€'.includes(c)) neu('punkt', c);
      else neu('halt', c);
    }
    // gesprochene Rechenzeichen gelten nur zwischen Zahlen und x
    const zahlig = (q, seite) => q && (q.art === 'zahl' || q.art === 'x' || q.art === 'konst' || (seite > 0 && (q.art === 'fn' || (q.art === 'op' && q.v === '('))) || (seite < 0 && q.art === 'op' && q.v === ')'));
    T.forEach((q, k) => { if (q.art === 'rede') { const ok = zahlig(T[k - 1], -1) && zahlig(T[k + 1], 1) || (q.v === '-' && T[k - 1] && T[k - 1].v === '=' && zahlig(T[k + 1], 1)); q.art = ok ? 'op' : 'wort'; } });
    return T;
  }
  const ganzeZahl = (n) => ({ b: bruch(BigInt(n)), dez: false, s: String(n) });

  // ---------- Zeichen zu einem Rechenbaum ----------
  function baum(T) {
    let i = 0, striche = 0; const op = (v) => T[i] && T[i].art === 'op' && T[i].v === v, da = (v) => (op(v) ? (i++, true) : false), fehler = () => { throw new Error('unlesbar'); };
    const summe = () => { let a = produkt(); for (;;) { if (da('+')) a = { a: '+', l: a, r: produkt() }; else if (da('-')) a = { a: '-', l: a, r: produkt() }; else return a; } };
    const beginnt = () => { const q = T[i], v = T[i - 1]; if (!q) return false; if (q.art === 'x' || q.art === 'konst') return v.art !== 'x' || fehler(); if (q.art === 'fn') return true; if (q.art === 'zahl') return fehler(); return q.v === '(' || (q.v === '|' && !striche); };
    const produkt = () => { let a = vorz(); for (;;) { if (da('*')) a = { a: '*', l: a, r: vorz() }; else if (da('/')) a = { a: '/', l: a, r: vorz() }; else if (beginnt()) a = { a: '*', l: a, r: potenz(), still: true }; else return a; } };
    const vorz = () => { if (da('-')) return { a: 'neg', x: vorz() }; if (da('+')) return vorz(); return potenz(); };
    const potenz = () => { const a = atom(); if (da('^')) return { a: '^', l: a, r: vorz() }; return a; };
    const atom = () => {
      const q = T[i]; if (!q) fehler();
      if (da('(')) { const s = striche; striche = 0; const a = summe(); striche = s; if (!da(')')) fehler(); return a; }
      if (op('|')) { i++; striche++; const a = summe(); if (!da('|')) fehler(); striche--; return { a: 'fn', n: 'abs', x: a }; }
      i++;
      if (q.art === 'zahl') return { a: 'zahl', ...q.v }; if (q.art === 'x') return { a: 'x' }; if (q.art === 'konst') return { a: 'konst', n: q.v };
      if (q.art === 'fn') {
        let h = null; if (op('^')) { if (q.v === 'sqrt') fehler(); i++; h = T[i] && T[i].art === 'zahl' ? { a: 'zahl', ...T[i++].v } : fehler(); }
        let x; if (op('(')) x = atom(); else if (q.v === 'sqrt') { if (!T[i] || !['zahl', 'x', 'konst'].includes(T[i].art)) fehler(); x = atom(); if (op('^')) fehler(); }
        else { if (!T[i] || !['zahl', 'x', 'konst'].includes(T[i].art) || (q.v === 'log' && T[i].art === 'zahl')) fehler(); x = potenz(); while (T[i] && (T[i].art === 'x' || T[i].art === 'konst')) { if (T[i - 1].art === 'x') fehler(); x = { a: '*', l: x, r: potenz(), still: true }; } }
        const f = { a: 'fn', n: q.v, x }; return h ? { a: '^', l: f, r: h } : f;
      }
      return fehler();
    };
    const a = summe(); if (i !== T.length) fehler(); return a;
  }
  const hat = (a, f) => f(a) || [a.l, a.r, a.x].some((q) => q && hat(q, f));
  const istKonst = (a) => !hat(a, (q) => q.a === 'x');

  // ---------- Baum ausrechnen: als Kommazahl und (wenn möglich) exakt als Bruch zweier Polynome ----------
  function rechner(a) {
    switch (a.a) {
      case 'zahl': { const v = wert(a.b); return () => v; } case 'x': return (x) => x; case 'konst': { const v = a.n === 'e' ? Math.E : Math.PI; return () => v; }
      case 'neg': { const f = rechner(a.x); return (x) => -f(x); } case 'fn': { const f = rechner(a.x), g = FN[a.n]; return (x) => g(f(x)); }
    }
    const l = rechner(a.l), r = rechner(a.r);
    return { '+': (x) => l(x) + r(x), '-': (x) => l(x) - r(x), '*': (x) => l(x) * r(x), '/': (x) => { const n = r(x); return n === 0 ? NaN : l(x) / n; }, '^': (x) => { const b = l(x), h = r(x); return b === 0 && h <= 0 ? NaN : Math.pow(b, h); } }[a.a];
  }
  // Größe der Zwischenwerte: daran hängt, wie viel Rundungsrauschen normal ist
  function groesse(a) { if (a.a === '+' || a.a === '-') { const l = groesse(a.l), r = groesse(a.r); return (x) => l(x) + r(x); } if (a.a === '*') { const l = groesse(a.l), r = groesse(a.r); return (x) => l(x) * r(x); } if (a.a === 'neg') return groesse(a.x); const f = rechner(a); return (x) => Math.abs(f(x)); }
  // { N, D, tabu }: N/D, tabu = Nenner, die nicht null werden dürfen. null = nicht exakt darstellbar
  function exakt(a) {
    const K = (b) => ({ N: kurz([b]), D: [EINS], tabu: [] });
    if (a.a === 'zahl') return K(a.b); if (a.a === 'x') return { N: [NULL, EINS], D: [EINS], tabu: [] }; if (a.a === 'konst') return null;
    if (a.a === 'neg') { const q = exakt(a.x); return q && { ...q, N: pskal(q.N, bruch(-1n)) }; }
    if (a.a === 'fn') { const q = exakt(a.x); if (!q || q.tabu.length || grad(q.N) > 0) return null; const v = bd(ko(q.N, 0), q.D[0]); if (a.n === 'abs') return K(v.z < 0n ? bneg(v) : v); if (a.n === 'sqrt') { const w = bwurzel(v); return w && K(w); } return null; }
    const l = exakt(a.l), r = exakt(a.r); if (!l || !r) return null; const tabu = [...l.tabu, ...r.tabu];
    if (a.a === '+' || a.a === '-') return kuerzen({ N: (a.a === '+' ? padd : pminus)(pmal(l.N, r.D), pmal(r.N, l.D)), D: pmal(l.D, r.D), tabu });
    if (a.a === '*') return kuerzen({ N: pmal(l.N, r.N), D: pmal(l.D, r.D), tabu });
    if (a.a === '/') { if (!r.N.length) throw new Error('durch null'); return kuerzen({ N: pmal(l.N, r.D), D: pmal(l.D, r.N), tabu: grad(r.N) > 0 ? [...tabu, r.N] : tabu }); }
    if (grad(r.N) > 0 || grad(r.D) > 0) return null; const h = bd(ko(r.N, 0), r.D[0]); if (!ganz(h)) return null; if (h.z > 12n || h.z < -12n) { if (grad(l.N) > 0 || grad(l.D) > 0) throw new Error('zu groß'); return null; } let n = Number(h.z), b = l;
    if (n <= 0) { if (!l.N.length) throw new Error('durch null'); if (grad(l.N) > 0) tabu.push(l.N); } if (n < 0) { b = { N: l.D, D: l.N }; n = -n; }
    let N = [EINS], D = [EINS]; for (let i = 0; i < n; i++) { N = pmal(N, b.N); D = pmal(D, b.D); } return kuerzen({ N, D, tabu });
  }
  function kuerzen(q) { const g = pggt(q.N, q.D); let N = q.N, D = q.D; if (grad(g) > 0) { N = pteil(N, g)[0]; D = pteil(D, g)[0]; } const k = D[D.length - 1]; return { N: pskal(N, bd(EINS, k)), D: pskal(D, bd(EINS, k)), tabu: q.tabu }; }

  // ---------- Suche am Graphen, wenn es exakt nicht geht ----------
  // Kleine „glatte“ Zahl in der Nähe, z. B. 3 statt 2,9999999999
  const glatt = (x) => { for (const n of [1, 2, 3, 4, 5, 6, 8, 10, 100]) { const z = Math.round(x * n) / n; if (Math.abs(z - x) < 1e-7 * (1 + Math.abs(x))) return z; } return null; };
  function suche(h, mag, lo, hi, weit) {
    const n = 8000, X = [], rausch = (x) => 1e-13 * mag(x) + 1e-300, nah = (x) => Math.abs(h(x)) <= rausch(x), S = []; for (let i = 0; i <= n; i++) { let x = lo + (hi - lo) * i / n; if (Math.abs(x) < 1e-12) x = 0; S.push([x, h(x)]); }
    const da = S.filter((q) => isFinite(q[1])); if (!da.length) return { X, art: 'leer' };
    let flach = 0, lang = 0, null0 = 0; for (const q of S) { if (isFinite(q[1]) && nah(q[0])) { null0++; lang = Math.max(lang, ++flach); } else flach = 0; }
    if (null0 === da.length && da.length > 50) return { X, art: 'immer' }; if (lang > 8) return { X, art: 'teils' };
    const merke = (x) => { const g = glatt(x); if (g !== null && isFinite(h(g)) && Math.abs(h(g)) <= 1e-12 * (1 + mag(g))) x = g; if (!X.some((q) => Math.abs(q - x) < 1e-6 * (1 + Math.abs(x)))) X.push(x); };
    const wechsel = (a, b) => { const m = halbieren(h, a, b), v = h(m); if (isFinite(v) && Math.abs(v) < 1e-6 * (1 + mag(m)) && Math.abs(v) < 1e-3 * Math.max(Math.abs(h(a)), Math.abs(h(b)))) merke(m); };
    for (let i = 0; i < n; i++) {
      const [a, p] = S[i], [b, q] = S[i + 1], z = i ? S[i - 1][1] : NaN;
      if (isFinite(p) && nah(a)) { merke(a); continue; }
      if (isFinite(p) && isFinite(q) && p * q < 0 && !nah(b)) wechsel(a, b);
      if (isFinite(p) && isFinite(q) && isFinite(z) && p * q > 0 && p * z > 0 && Math.abs(p) <= Math.abs(q) && Math.abs(p) <= Math.abs(z)) { let u = S[i - 1][0], o = b; for (let k = 0; k < 120; k++) { const m1 = u + (o - u) * .382, m2 = u + (o - u) * .618; if (Math.abs(h(m1)) < Math.abs(h(m2))) o = m2; else u = m1; } const m = (u + o) / 2, g = glatt(m), w = g !== null && isFinite(h(g)) ? g : m; if (Math.abs(h(w)) < 1e-12 * (1 + mag(w))) merke(w); }
      if (isFinite(p) !== isFinite(q)) { let u = a, o = b; const l = isFinite(p); for (let k = 0; k < 80; k++) { const m = (u + o) / 2; if (isFinite(h(m)) === l) u = m; else o = m; } const r = l ? u : o, g = glatt(r); if (g !== null && Math.abs(g - r) < 1e-9) { if (isFinite(h(g)) && Math.abs(h(g)) <= 1e-12 * (1 + mag(g))) merke(g); } else if (Math.abs(h(r)) < 1e-7) merke(r); }
    }
    if (weit) for (const v of [1, -1]) { let a = v > 0 ? hi : -lo; for (let k = 0; k < 4000 && a < weit; k++) { const b = a * 1.0013, p = h(v * a), q = h(v * b); if (isFinite(p) && isFinite(q) && Math.abs(p) > rausch(v * a) && Math.abs(q) > rausch(v * b) && p * q < 0) wechsel(Math.min(v * a, v * b), Math.max(v * a, v * b)); else if (p === 0 && isFinite(q) && q !== 0) merke(v * a); a = b; } }
    return { X: X.sort((a, b) => a - b), art: '' };
  }

  // ---------- Zahlen schreiben ----------
  const HOCH = (n) => String(n).replace('-', '⁻').replace(/\d/g, (d) => HOCHZAHL[d]);
  const runde = (v) => { const a = Math.abs(v); return a === 0 || a >= .1 ? Math.round(v * 100) / 100 : +v.toPrecision(2); };
  const zahl = (v) => { const a = Math.abs(v); if (a < 1e-9) return '0'; if (a >= 1e7 || a < 1e-6) { const e = Math.floor(Math.log10(a)); return (Math.round(v / 10 ** e * 100) / 100).toLocaleString('de-DE').replace('-', '−') + ' · 10' + HOCH(e); } const r = runde(v); return (r === 0 ? 0 : r).toLocaleString('de-DE', { maximumFractionDigits: 8, useGrouping: a >= 10000 }).replace('-', '−'); };
  const genau = (v) => Math.abs(runde(v) - v) < 1e-9 * Math.max(1, Math.abs(v)) && Math.abs(v) < 1e7 && (v === 0 || Math.abs(v) >= 1e-6);
  const dezimal = (b) => { let n = b.n, k = 0; while (n % 10n === 0n) { n /= 10n; k++; } while (n % 2n === 0n) { n /= 2n; k++; } while (n % 5n === 0n) { n /= 5n; k++; } return n === 1n && k <= 6 ? wert(b) : null; };

  // ==================== 2 Rechenweg ====================
  // ---------- Rechenbaum -> Formel (Knoten für den Satz) und Klartext ----------
  const strichrechnung = (a) => a.a === '+' || a.a === '-' || a.a === 'neg', ein = (a, f) => (f ? { klammer: satzbaum(a) } : satzbaum(a)), kl = (a, f) => (f ? `(${klartext(a)})` : klartext(a));
  function satzbaum(a) {
    switch (a.a) {
      case 'zahl': return a.s; case 'x': return 'x'; case 'konst': return a.n; case 'neg': return [{ vz: '−' }, ein(a.x, strichrechnung(a.x))];
      case '+': return [satzbaum(a.l), '+', ein(a.r, a.r.a === 'neg')]; case '-': return [satzbaum(a.l), '−', ein(a.r, strichrechnung(a.r))];
      case '*': return [ein(a.l, a.l.a === '+' || a.l.a === '-'), ...(a.still && a.l.a !== 'fn' ? [] : ['·']), ein(a.r, strichrechnung(a.r))];
      case '/': return { bruch: [satzbaum(a.l), satzbaum(a.r)] }; case '^': return { hoch: [ein(a.l, !['zahl', 'x', 'konst'].includes(a.l.a)), satzbaum(a.r)] };
      default: return a.n === 'sqrt' ? { wurzel: satzbaum(a.x) } : a.n === 'abs' ? { betrag: satzbaum(a.x) } : [a.n, { klammer: satzbaum(a.x) }];
    }
  }
  function klartext(a) {
    switch (a.a) {
      case 'zahl': return a.s; case 'x': return 'x'; case 'konst': return a.n; case 'neg': return '−' + kl(a.x, strichrechnung(a.x));
      case '+': return `${klartext(a.l)} + ${kl(a.r, a.r.a === 'neg')}`; case '-': return `${klartext(a.l)} − ${kl(a.r, strichrechnung(a.r))}`;
      case '*': return kl(a.l, a.l.a === '+' || a.l.a === '-') + (a.still && a.l.a !== 'fn' && a.l.a !== '/' ? '' : ' · ') + kl(a.r, strichrechnung(a.r) || a.r.a === '/');
      case '/': return `${kl(a.l, strichrechnung(a.l))}/${kl(a.r, strichrechnung(a.r) || a.r.a === '*' || a.r.a === '/')}`;
      case '^': return kl(a.l, !['zahl', 'x', 'konst'].includes(a.l.a)) + (a.r.a === 'zahl' && /^\d+$/.test(a.r.s) ? HOCH(a.r.s) : a.r.a === 'zahl' || a.r.a === 'x' ? '^' + klartext(a.r) : `^(${klartext(a.r)})`);
      default: return a.n === 'sqrt' ? `√(${klartext(a.x)})` : a.n === 'abs' ? `|${klartext(a.x)}|` : `${a.n}(${klartext(a.x)})`;
    }
  }

  // Zahlen als Formelstück: ganze Zahl, Kommazahl (wenn die Aufgabe Kommazahlen hat) oder Bruch
  let mitKomma = false;
  const kurzgenug = (n) => { if (String(n).replace('-', '').length > 9) throw new Error('zu lang'); return String(n).replace('-', ''); };
  const betragText = (b) => { if (ganz(b)) return kurzgenug(b.z); const d = mitKomma ? dezimal(b) : null; if (d !== null) { const s = Math.abs(d).toLocaleString('de-DE', { maximumFractionDigits: 6, useGrouping: false }); if (s.length < 9) return s; } return null; };
  const bk = (b) => { const t = betragText(b), s = t === null ? { bruch: [kurzgenug(b.z), kurzgenug(b.n)] } : t; return b.z < 0n ? [{ vz: '−' }, s] : s; };
  const bt = (b) => { const t = betragText(b); return (b.z < 0n ? '−' : '') + (t === null ? `${kurzgenug(b.z)}/${kurzgenug(b.n)}` : t); };
  const inKl = (b) => (b.z < 0n ? { klammer: bk(b) } : bk(b)), inKlT = (b) => (b.z < 0n ? `(${bt(b)})` : bt(b));
  const betrag = (b) => (b.z < 0n ? bneg(b) : b), eins = (b) => b.z === b.n;
  const xk = (n) => (n === 1 ? 'x' : { hoch: ['x', String(n)] }), xt = (n) => (n === 1 ? 'x' : 'x' + HOCH(n));
  // Polynom -> [Formel, Text]. ton: Farben je Hochzahl (für a, b, c)
  function polySatz(p, ton) {
    const k = [], g = []; for (let n = grad(p); n >= 0; n--) { const c = ko(p, n); if (istNull(c)) continue; const b = betrag(c), neg = c.z < 0n, farb = (q) => (ton && ton[n] !== undefined ? { in: q, ton: ton[n], n: 'abc'[2 - n] } : q), erst = !k.length;
      if (neg) k.push(erst ? { vz: '−' } : '−'); else if (!erst) k.push('+'); g.push(erst ? (neg ? '−' : '') : neg ? ' − ' : ' + ');
      if (n === 0) { k.push(farb(bk(b))); g.push(bt(b)); } else { if (!eins(b)) { k.push(farb(bk(b))); g.push(betragText(b) === null ? `${bt(b)} · ` : bt(b)); } k.push(xk(n)); g.push(xt(n)); } }
    return k.length ? [k, g.join('')] : ['0', '0'];
  }
  // Ist die Seite schon fertig zusammengefasst (jede Hochzahl höchstens einmal, keine Klammern)?
  function fertig(a) {
    const n = []; const teil = (q) => { if (q.a === '+' || q.a === '-') return teil(q.l) && teil(q.r); if (q.a === 'neg') return teil(q.x) && !strichrechnung(q.x); let x = q; if (x.a === '*' && istKonst(x.l) && zahlig(x.l)) x = x.r; if (x.a === 'x') return n.push(1), true; if (x.a === '^' && x.l.a === 'x' && x.r.a === 'zahl' && ganz(x.r.b) && x.r.b.z > 1n) return n.push(Number(x.r.b.z)), true; if (x === q && zahlig(x)) return n.push(0), true; return false; };
    const zahlig = (q) => q.a === 'zahl' || (q.a === '/' && q.l.a === 'zahl' && q.r.a === 'zahl' && ganz(q.l.b) && ganz(q.r.b) && ggt(q.l.b.z, q.r.b.z) === 1n && q.r.b.n === 1n && q.r.b.z !== 1n);
    return teil(a) && new Set(n).size === n.length;
  }

  // ---------- Gleichung lösen ----------
  // Ergebnis: { zeilen, X:[{x, b?}], art: ''|'nie'|'immer'|'teils'|'unklar'|'viele', bereich }
  function loesen(L, R) {
    const Z = [], setz = (l, r, name, info, o = {}) => { const z = { l: l[0], r: r[0], klar: `${l[1]} = ${r[1]}`, name, info, fl: 0, fr: 2, gruppe: 0, ...o }; Z.push(z); return z; };
    const opf = (k, t) => { const z = Z[Z.length - 1]; z.op = k; z.opText = t; };
    const seite = (a) => [satzbaum(a), klartext(a)], el = exakt(L), er = exakt(R);
    setz(seite(L), seite(R), 'Aufgabe', 'Gesucht ist das x, bei dem beide Seiten gleich groß sind.');
    if (!el || !er) { const w = betragWurzel(L, R, er, Z, setz, opf) || betragWurzel(R, L, el, Z, setz, opf); return w || { zeilen: Z, ...amGraphen(L, R) }; }
    const tabu = [...el.tabu, ...er.tabu], verboten = (x) => tabu.some((p) => (x.b ? istNull(pwertB(p, x.b)) : grad(pggt(p, pab)) > 0 && Math.abs(pwert(p, x.x)) < 1e-9)); let pab = [];
    let pl, pr, sl = fertig(L) && seite(L), sr = fertig(R) && seite(R);
    if (grad(el.D) > 0 || grad(er.D) > 0) {
      const G = pteil(pmal(el.D, er.D), pggt(el.D, er.D))[0], g = polySatz(G); opf(['·', G.filter((c) => !istNull(c)).length > 1 ? { klammer: g[0] } : g[0]], `· (${g[1]})`);
      pl = pmal(el.N, pteil(G, el.D)[0]); pr = pmal(er.N, pteil(G, er.D)[0]); setz(polySatz(pl), polySatz(pr), 'Nenner weg', 'Beide Seiten werden mit dem Nenner malgenommen. Er darf nicht null sein.'); sl = sr = null;
    } else {
      pl = pskal(el.N, bd(EINS, el.D[0])); pr = pskal(er.N, bd(EINS, er.D[0]));
      if (!sl || !sr) { const a = sl || polySatz(pl), b = sr || polySatz(pr); if (`${a[1]} = ${b[1]}` !== Z[0].klar) setz(a, b, 'Zusammenfassen', 'Klammern auflösen und Gleiches zusammenzählen. Der Wert ändert sich nicht.'); }
    }
    const P = pminus(pl, pr); pab = P; let X = [], art = '', fl = 0, fr = 2;
    const zeile = (name, info, o) => setz(polySatz(pl), polySatz(pr), name, info, { fl, fr, ...o });
    // Glied q·xⁿ auf beiden Seiten abziehen
    const weg = (n, q, info) => { const g = [...Array(n).fill(NULL), q], neg = q.z < 0n, t = polySatz(pskal(g, bruch(neg ? -1n : 1n))); opf([neg ? '+' : '−', t[0]], `${neg ? '+' : '−'} ${t[1]}`); pl = pminus(pl, g); pr = pminus(pr, g); zeile('Umformen', info); };
    const G = (n) => (n === 0 ? 'Die Zahl ohne x' : `Das Glied mit ${xt(n)}`);
    // v·xⁿ = Zahl: erst alles mit x nach links, dann die Zahl nach rechts, dann teilen
    const aufloesen = (n) => {
      if (istNull(ko(pl, n)) && !istNull(ko(pr, n))) { [pl, pr, fl, fr] = [pr, pl, fr, fl]; zeile('Seiten tauschen', 'Beide Seiten sind gleich, also darf man sie vertauschen.'); }
      if (!istNull(ko(pr, n))) weg(n, pr[n], `${G(n)} verschwindet rechts, wenn man es auf beiden Seiten ${pr[n].z < 0n ? 'dazuzählt' : 'abzieht'}.`);
      if (istNull(ko(pl, n))) return null;
      if (!istNull(ko(pl, 0))) weg(0, pl[0], `${G(0)} verschwindet links, wenn man sie auf beiden Seiten ${pl[0].z < 0n ? 'dazuzählt' : 'abzieht'}.`);
      const a = pl[n]; if (!eins(a)) { const um = betrag(a).z === 1n || (a.n !== 1n && !(mitKomma && dezimal(a) !== null)), q = um ? bd(EINS, a) : a; pl = pskal(pl, bd(EINS, a)); pr = pskal(pr, bd(EINS, a)); opf([um ? '·' : ':', inKl(q)], `${um ? '·' : ':'} ${inKlT(q)}`); if (n > 1) zeile('Umformen', `Jetzt steht ${xt(n)} allein.`); }
      return ko(pr, 0);
    };
    const stufen = P.map((c, i) => [i, c]).filter(([i, c]) => i && !istNull(c));
    if (grad(P) > 0) for (let n = grad(pr); n > 0; n--) if (!istNull(ko(pr, n)) && istNull(ko(P, n)) && (grad(P) < n || stufen.length === 1)) weg(n, pr[n], `${G(n)} steht auf beiden Seiten und fällt weg.`);
    const rein = stufen.length === 1 && [pl, pr].every((p) => p.every((c, i) => !i || i === stufen[0][0] || istNull(c)));
    if (grad(P) < 1) {
      if (grad(pr) > 0) weg(grad(pr), pr[grad(pr)], 'Das x fällt auf beiden Seiten weg.'); while (grad(pr) > 0) weg(grad(pr), pr[grad(pr)], 'Auch dieses Glied fällt weg.');
      art = P.length ? 'nie' : 'immer'; const z = Z[Z.length - 1]; z.info = art === 'nie' ? 'Das ist falsch, egal welches x man einsetzt.' : 'Das stimmt immer, egal welches x man einsetzt.';
    } else if (rein || grad(P) === 1) {
      const n = stufen[stufen.length - 1][0], k = aufloesen(n);
      if (n === 1) X = [{ x: wert(k), b: k }];
      else {
        const w = [{ wurzel: bk(k), grad: n > 2 ? String(n) : undefined }], wt = `${n > 2 ? HOCH(n) : ''}√(${bt(k)})`; opf([{ wurzel: ' ', grad: n > 2 ? String(n) : undefined }], n > 2 ? `${n}. Wurzel ziehen` : 'Wurzel ziehen');
        if (n % 2 === 0 && k.z < 0n) { delete Z[Z.length - 1].op; delete Z[Z.length - 1].opText; art = 'nie'; Z[Z.length - 1].info = `${xt(n)} kann nie negativ sein. Darum gibt es keine Lösung.`; }
        else if (istNull(k)) X = [{ x: 0, b: NULL }];
        else { const neg = k.z < 0n; setz(['x', 'x'], n % 2 ? (neg ? [[{ vz: '−' }, { wurzel: bk(bneg(k)), grad: String(n) }], `−${HOCH(n)}√(${bt(bneg(k))})`] : [w, wt]) : [[{ vz: '±' }, ...w], '±' + wt], 'Wurzel ziehen', n % 2 ? 'Bei ungerader Hochzahl gibt es genau eine Wurzel.' : 'Plus und Minus, denn auch eine negative Zahl wird beim Quadrieren positiv.', { fl, fr }); X = nullstellenP(P); }
      }
    } else {
      // alles nach links; steht das größere Glied rechts, vorher tauschen
      if (grad(pr) === grad(P) && P[grad(P)].z < 0n && grad(pl) < grad(pr)) { [pl, pr, fl, fr] = [pr, pl, fr, fl]; zeile('Seiten tauschen', 'Beide Seiten sind gleich, also darf man sie vertauschen.'); }
      if (pr.length) { const t = [], s = []; for (let n = grad(pr); n >= 0; n--) if (!istNull(ko(pr, n))) { const neg = pr[n].z < 0n, g = polySatz([...Array(n).fill(NULL), betrag(pr[n])]); t.push(neg ? '+' : '−', g[0]); s.push(`${neg ? '+' : '−'} ${g[1]}`); } opf(t, s.join(' ')); pl = pminus(pl, pr); pr = []; }
      const kv = pl.reduce((s, c) => s * c.n / ggt(s, c.n), 1n), ABC = grad(pl) === 2 && kv === 1n ? { 2: '#8f5c00', 1: '#7a34a0', 0: '#b01e6a' } : undefined;
      const ganzzahlig = kv === 1n || (mitKomma && pl.every((c) => dezimal(c) !== null)), ton = grad(pl) === 2 && ganzzahlig ? { 2: '#8f5c00', 1: '#7a34a0', 0: '#b01e6a' } : ABC, schon = Z[Z.length - 1], t = polySatz(pl, ton);
      if (schon.klar === `${t[1]} = 0`) schon.l = t[0]; else setz(t, ['0', '0'], 'Nullform', 'Alles steht links, rechts bleibt null.', { fl: null, fr: null });
      let abc = ton; if (!ganzzahlig) { const k = bruch(kv); opf(['·', bk(k)], `· ${bt(k)}`); pl = pskal(pl, k); abc = grad(pl) === 2 ? { 2: '#8f5c00', 1: '#7a34a0', 0: '#b01e6a' } : undefined; const u = polySatz(pl, abc); setz(u, ['0', '0'], 'Brüche weg', 'Mit dem gemeinsamen Nenner malnehmen.', { fl: null, fr: null }); }
      Z[Z.length - 1].fl = Z[Z.length - 1].fr = null;
      if (grad(pl) === 2) {
        const [c, b, a] = [0, 1, 2].map((n) => ko(pl, n)), D = bm(bx(b, b), bx(bruch(4n), bx(a, c))), w = bwurzel(D), za = bx(bruch(2n), a), F = (q, n) => ({ in: q, ton: abc[n], slot: 'abc'[2 - n] });
        Z[Z.length - 1].info = `Hier ist a = ${bt(a)}, b = ${bt(b)} und c = ${bt(c)}.`;
        const formel = { bruch: [[{ vz: '−' }, F('b', 1), '±', { wurzel: [{ hoch: [F('b', 1), '2'] }, '−', '4', '·', F('a', 2), '·', F('c', 0)] }], ['2', '·', F('a', 2)]] };
        setz(['x', 'x'], [{ bruch: [[{ vz: '−' }, F(inKl(b), 1), '±', { wurzel: [{ hoch: [F(inKl(b), 1), '2'] }, '−', '4', '·', F(inKl(a), 2), '·', F(inKl(c), 0)] }], ['2', '·', F(inKl(a), 2)]] }, `(−${inKlT(b)} ± √(${inKlT(b)}² − 4 · ${inKlT(a)} · ${inKlT(c)}))/(2 · ${inKlT(a)})`], 'abc-Formel', 'Die abc-Formel heißt auch Mitternachtsformel. Für a, b und c stehen hier die Zahlen aus der Zeile darüber.', { vorher: formel, fl: null, fr: null, gruppe: 1 });
        const wurz = (d) => (ganz(d) && d.z >= 0n ? `√${bt(d)}` : `√(${bt(d)})`), kopf = (rad) => ({ bruch: [[...(istNull(b) ? [{ vz: '±' }] : [bk(bneg(b)), '±']), rad], bk(za)] }), kt = (rad) => `(${istNull(b) ? '±' : bt(bneg(b)) + ' ± '}${rad})/${inKlT(za)}`;
        const r = [kopf({ wurzel: bk(D) })]; let rt = kt(wurz(D)); if (w && !istNull(D)) { r.push('=', kopf(bk(w))); rt += ' = ' + kt(bt(w)); }
        else if (D.z > 0n && ganz(D) && [a, b, c].every(ganz)) { let s = 1n, q = D.z; for (let i = 2n; i * i <= q && i < 3000n; i++) while (q % (i * i) === 0n) { q /= i * i; s *= i; } const A = za.z, g0 = ggt(ggt(b.z, s), A), g = A < 0n ? -g0 : g0, p = bruch(-b.z / g), m = s / g0, n = A / g; if (g0 > 1n) { const wz = [...(m > 1n ? [kurzgenug(m)] : []), { wurzel: kurzgenug(q) }], ob = istNull(p) ? [{ vz: '±' }, ...wz] : [bk(p), '±', ...wz]; r.push('=', ...(n === 1n ? ob : [{ bruch: [ob, kurzgenug(n)] }])); const ot = `${istNull(p) ? '±' : bt(p) + ' ± '}${m > 1n ? m : ''}√${q}`; rt += ' = ' + (n === 1n ? ot : `(${ot})/${n}`); } }
        setz(['x', 'x'], [r, rt], 'Ausrechnen', D.z < 0n ? `Unter der Wurzel steht ${bt(D)}. Aus einer negativen Zahl kann man hier keine Wurzel ziehen.` : istNull(D) ? 'Unter der Wurzel steht 0. Darum gibt es nur eine Lösung.' : 'Einmal mit Plus und einmal mit Minus rechnen, das ergibt zwei Lösungen.', { fl: null, fr: null, gruppe: 1 });
        if (D.z < 0n) art = 'nie'; else X = nullstellenP(pl);
      } else {
        const ra = rationale(normiert(pl)); X = nullstellenP(pl); let rest = pl; const fak = [];
        for (const q of ra.sort((p, r) => wert(p) - wert(r))) { const f = [bneg(q), EINS]; let n = 0; for (;;) { const [e, m] = pteil(rest, f); if (m.length) break; rest = e; n++; } const s = polySatz(f), k = istNull(q) ? 'x' : { klammer: s[0] }, t2 = istNull(q) ? 'x' : `(${s[1]})`; fak.push([n > 1 ? { hoch: [k, String(n)] } : k, t2 + (n > 1 ? HOCH(n) : '')]); }
        if (fak.length) { const s = polySatz(rest); if (grad(rest) > 0) fak.push([{ klammer: s[0] }, `(${s[1]})`]); else if (!eins(rest[0])) fak.unshift([bk(rest[0]), bt(rest[0])]); setz([fak.map((q) => q[0]), fak.map((q) => q[1]).join(' · ')], ['0', '0'], 'In Faktoren zerlegen', 'Ein Produkt ist genau dann null, wenn einer der Faktoren null ist.', { fl: null, fr: null }); }
        if (!X.length) art = 'nie';
      }
    }
    const raus = X.filter(verboten); X = X.filter((x) => !verboten(x)); if (raus.length && !X.length && !art) art = 'nie';
    const ausnahmen = art === 'immer' ? [...new Set(tabu.flatMap((p) => nullstellenP(p)).map((q) => zahl(q.x)))] : [];
    return { zeilen: Z, X, art, raus, ausnahmen, voll: true };
  }
  // |2x − 1| = 7 und √(x + 5) = 3 mit echtem Rechenweg: innen linear, gegenüber eine Zahl
  function betragWurzel(L, R, er, Z, setz, opf) {
    if (!er || er.tabu.length || grad(er.N) > 0 || L.a !== 'fn' || !['abs', 'sqrt'].includes(L.n)) return null; const e = exakt(L.x); if (!e || e.tabu.length || grad(e.D) > 0 || grad(e.N) !== 1) return null;
    const p = pskal(e.N, bd(EINS, e.D[0])), c = bd(ko(er.N, 0), er.D[0]), k = (v) => [bk(v), bt(v)], a = ko(p, 1), b = ko(p, 0), fertigX = (X, art = '') => ({ zeilen: Z, X, art, raus: [], ausnahmen: [], voll: true });
    const drin = [satzbaum(L.x), klartext(L.x)], geht = c.z >= 0n;
    const lin = (v) => {   // a·x + b = v zu Ende rechnen
      let r = v; if (!istNull(b)) { const q = k(betrag(b)), o = b.z < 0n ? '+' : '−'; opf([o, q[0]], `${o} ${q[1]}`); r = ko(pminus([v], [b]), 0); if (!eins(a)) setz(polySatz([NULL, a]), k(r), 'Umformen', 'Die Zahl ohne x kommt auf die andere Seite.'); }
      if (!eins(a)) { opf([':', inKl(a)], `: ${inKlT(a)}`); r = bd(r, a); } if (!istNull(b) || !eins(a)) setz(['x', 'x'], k(r), 'x steht allein', ''); return r;
    };
    if (L.n === 'abs') {
      if (!geht) { Z[0].info = 'Ein Betrag ist der Abstand zur Null und nie negativ. Deshalb kann links keine negative Zahl herauskommen.'; return fertigX([], 'nie'); }
      Z[0].info = 'Der Betrag ist der Abstand zur Null. Innen darf also beides stehen: die Zahl selbst oder ihr Gegenteil.'; const F = istNull(c) ? [c] : [c, bneg(c)], X = [];
      F.forEach((v, i) => { setz(drin, k(v), F.length > 1 ? `${i + 1}. Fall` : 'Ohne Betrag', F.length < 2 ? 'Nur die Null hat den Abstand 0.' : i ? 'Innen steht das Gegenteil der Zahl.' : 'Innen steht die Zahl selbst.'); const x = lin(v); X.push({ x: wert(x), b: x }); }); return fertigX(X.sort((m, n) => m.x - n.x));
    }
    if (!geht) { Z[0].info = 'Eine Wurzel ist nie negativ. Deshalb gibt es keine Zahl, die hier passt.'; return fertigX([], 'nie'); }
    opf([{ klammer: ' ' }, { hoch: ['', '2'] }], 'quadrieren'); setz(drin, k(bx(c, c)), 'Quadrieren', 'Quadrieren hebt die Wurzel auf. Das geht, weil rechts keine negative Zahl steht.'); const x = lin(bx(c, c)); return fertigX([{ x: wert(x), b: x }]);
  }
  function amGraphen(L, R) {
    const f = rechner(L), g = rechner(R), mf = groesse(L), mg = groesse(R), trig = [L, R].some((a) => hat(a, (q) => q.a === 'fn' && ['sin', 'cos', 'tan'].includes(q.n)));
    const e = suche((x) => f(x) - g(x), (x) => mf(x) + mg(x), -10, 10, trig ? 0 : 1000); let art = e.art;
    if (!art && !e.X.length) art = 'unklar'; if (!art && e.X.length > 4) art = 'viele';
    return { X: e.X.map((x) => ({ x })), art, bereich: trig ? 10 : 1000, trig, gesucht: true, raus: [], ausnahmen: [] };
  }

  // ---------- Besondere Punkte einer Funktion ----------
  function untersuchen(A) {
    const f = rechner(A), e = exakt(A);
    if (e) {   // exakt und vollständig
      const tab = e.tabu.flatMap((p) => nullstellenP(p)), P = nullstellenP(e.D), eindeutig = (Q) => Q.filter((q, i) => Q.findIndex((r) => Math.abs(r.x - q.x) < 1e-9) === i), an = (Q, x) => Q.some((q) => Math.abs(q.x - x) < 1e-9);
      const glattF = (x) => pwert(e.N, x) / pwert(e.D, x), N = grad(e.N) < 1 ? [] : nullstellenP(e.N).filter((q) => !an(tab, q.x)), S = pminus(pmal(pabl(e.N), e.D), pmal(e.N, pabl(e.D)));
      const E = nullstellenP(S).filter((q) => !an(tab, q.x) && !an(P, q.x)).map((q) => { const d = 1e-4 * (1 + Math.abs(q.x)), s = [-1, 1].map((v) => Math.sign(pwert(S, q.x + v * d))); return s[0] === s[1] ? null : [q.x, glattF(q.x), s[0] > 0 ? 1 : -1]; }).filter(Boolean);
      return { f, N: N.map((q) => q.x), E, Q: P.map((q) => q.x), Luecken: eindeutig(tab.filter((q) => !an(P, q.x))).map((q) => [q.x, glattF(q.x)]), voll: true, null0: !e.N.length, grad: grad(e.D) === 0 ? grad(e.N) : 9 };
    }
    const mag = groesse(A), arg = []; hat(A, (q) => { if (q.a === 'fn' && ['sin', 'cos', 'tan'].includes(q.n)) { const g = rechner(q.x), s = Math.abs(g(.013) - g(0)) / .013; if (s > 1e-6) arg.push(s); } return false; });
    const k = arg.length ? Math.max(...arg) : 0, R = k ? Math.min(2 * Math.PI / k, 40) : 5, r = R * 1.0003, s = suche(f, mag, -r, r, 0), n = 4000, E = [], Q = [], Luecken = [];
    const nenner = []; hat(A, (q) => { if (q.a === '/' && !istKonst(q.r)) nenner.push(q.r); if (q.a === '^' && !istKonst(q.l) && istKonst(q.r) && rechner(q.r)(0) < 0) nenner.push(q.l); if (q.a === 'fn' && q.n === 'tan') nenner.push({ a: 'fn', n: 'cos', x: q.x }); return false; });
    for (const d of nenner) for (const x of suche(rechner(d), groesse(d), -r, r, 0).X) { if ([...Q, ...Luecken.map((q) => q[0])].some((q) => Math.abs(q - x) < 1e-6)) continue; const a = f(x - 1e-6), b = f(x + 1e-6); if ([a, b].some((v) => isFinite(v) && Math.abs(v) > 1e4)) Q.push(x); else if (isFinite(a) && isFinite(b) && Math.abs(a - b) < 1e-3 * (1 + Math.abs(a))) Luecken.push([x, (a + b) / 2]); }
    const amRand = (x) => Q.concat(Luecken.map((q) => q[0])).some((q) => Math.abs(q - x) < 1e-4);
    if (!s.art) for (let i = 1; i < n; i++) { const d = 2 * R / n, x = -R + d * i, [a, b, c] = [f(x), f(x + d), f(x - d)]; if (![a, b, c].every(isFinite)) continue; const v = a >= b && a > c ? 1 : a <= b && a < c ? -1 : 0; if (!v) continue; let u = x - d, o = x + d; for (let j = 0; j < 100; j++) { const p = u + (o - u) * .382, q = u + (o - u) * .618; if (f(p) * v > f(q) * v) o = q; else u = p; } let m = (u + o) / 2; const g = Math.abs(Math.round(m * 1000) / 1000 - m) < 1e-5 ? Math.round(m * 1000) / 1000 : m; if (Math.abs(f(g) - f(m)) < 1e-9 * (1 + Math.abs(f(m)))) m = g; const y = f(m); if (!isFinite(y) || amRand(m) || (y - f(m - d)) * v < 1e-9 * (1 + mag(m)) || (y - f(m + d)) * v < 1e-9 * (1 + mag(m)) || Math.abs(f(m + 1e-7) - y) > 1e-3 * (1 + Math.abs(y)) || Math.abs(f(m - 1e-7) - y) > 1e-3 * (1 + Math.abs(y))) continue; E.push([m, Math.abs(y) < 1e-12 ? 0 : y, v]); }
    // Definitionsbereich: hört die Kurve im Fenster auf?
    let ab = null, bis = null; const da = (x) => isFinite(f(x)); const W = Array.from({ length: 2001 }, (_, i) => -R + R * i / 1000 + 1e-7), L = W.map(da), wechsel = L.reduce((q, v, i) => q + (i && v !== L[i - 1] ? 1 : 0), 0);
    if (wechsel === 1) { const i = L.findIndex((v, j) => j && v !== L[j - 1]); let u = W[i - 1], o = W[i]; const l = L[i - 1]; for (let j = 0; j < 60; j++) { const m = (u + o) / 2; if (da(m) === l) u = m; else o = m; } const g = glatt(o), x = g !== null && Math.abs(g - o) < 1e-9 ? g : o; if (l) bis = [x, da(x)]; else ab = [x, da(x)]; }
    return { f, N: s.art === 'immer' || s.art === 'teils' ? [] : s.X, E, Q, Luecken, R, k, ab, bis, null0: s.art === 'immer', teils: s.art === 'teils', leer: s.art === 'leer', trig: k > 0, grad: 9 };
  }

  // ---------- Was ist an dem Text Mathe? ----------
  const ERLAUBT = new Set('zeichne zeichnen zeig zeige plotte plotten plot male skizziere skizze mir die den das der dem einen eine ein bitte mal funktion graph graphen funktionsgraph kurve parabel gerade hyperbel von zu zur für aus wie sieht was ist sind hat nullstellen nullstelle scheitelpunkt scheitel hochpunkt tiefpunkt extrempunkte berechne bestimme finde gib und term'.split(' '));
  function erkennen(text) {
    if (text.length > 160) return null; let T; try { T = zerlegen(text); } catch (e) { return null; }
    const lauf = []; let q = null; T.forEach((t, i) => { if (['zahl', 'x', 'konst', 'fn', 'op', 'def'].includes(t.art)) { if (!q || t.art === 'def') lauf.push(q = { T: [], von: i }); q.T.push(t); q.bis = i; } else q = null; });
    const istOp = (t, v) => t && t.art === 'op' && t.v === v, K = [];
    for (const l of lauf) {
      if (!l.T.some((t) => t.art === 'x' || t.art === 'def')) { if (l.T.length > 1 || lauf.length === 1) l.leer = true; continue; }
      if (l.T.length === 1 && l.T[0].art === 'x') continue;
      const v = T[l.von - 1], n = T[l.bis + 1]; let gut = true;
      if (v && (v.art === 'halt' || (v.art === 'wort' && (v.v.length === 1 || !l.T[0].vor)))) gut = false;
      if (n && (n.art === 'halt' || (n.art === 'wort' && (n.v.length === 1 || !n.vor)))) gut = false;
      if (v && istOp(l.T[0], '-') && l.T[1] && l.T[1].vor && v.art === 'wort') gut = false;   // „Aufgabe - 3x“: Strich oder Minus?
      K.push({ ...l, gut });
    }
    const gl = K.filter((l) => l.T[0].art !== 'def' && l.T.some((t) => istOp(t, '='))), trivial = (l) => l.T.length === 3 && l.T[0].art === 'x' && l.T[2].art === 'zahl' && istOp(l.T[1], '=');
    let C = K; if (gl.length > 1) C = K.filter((l) => !trivial(l)); if (C.length !== 1 || !C[0].gut) return null;
    const t = C[0].T, worte = T.filter((w) => w.art === 'wort');
    if (trivial(C[0])) return null;
    try {
      if (t[0].art === 'def') return { art: 'funktion', A: baum(t.slice(1)), name: t[0].v === 'y' ? 'y' : t[0].v.trim()[0].toLowerCase() };
      const i = t.findIndex((w) => istOp(w, '=')); if (i < 0) return worte.every((w) => ERLAUBT.has(w.v)) && !T.some((w) => w.art === 'halt') ? { art: 'funktion', A: baum(t), name: 'y' } : null;
      return { art: 'gleichung', L: baum(t.slice(0, i)), R: baum(t.slice(i + 1)) };
    } catch (e) { return null; }
  }

  // ==================== 3 Satz ====================
  const Z = window.Zeichner.prototype, TAU = Math.PI * 2;
  // Heftpapier und Füllertinte. wirbel ist klein, damit Formeln ruhig ineinander übergehen
  window.WELTEN.mathe = { grund: '#e6edf1', tinte: '#131f52', leise: '#3b4876', flaeche: '#d0dce4', farben: ['#1f37b4', '#c92f17', '#08705f', '#8f5c00', '#7a34a0', '#131f52'], form: 2, add: false, halo: 0, wirbel: 9 };
  const ruhig = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255), misch = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  Z.farbeOder = function (t) { return Array.isArray(t) ? t : t == null ? hex(this.w.tinte) : this.ton(t); };
  Z.papier = function () { return hex(this.w.grund); };

  // ---------- Teilchen holen, setzen, verwandeln ----------
  // Der Vorrat ist sortiert, weil spätere Teilchen über früheren liegen. ebene: 0 Raster, 1 Linien, 2 Punkte, 3 Schrift
  Z.nimm = function (n, ebene = 1) {
    if (!this.s.gleichlauf) gleichlauf(this.s); const F = this.s.frei; if (this.sortiert !== F) { F.sort((a, b) => a - b); this.sortiert = F; }
    n = Math.min(n, F.length); const ab = this.s.N * [0, .36, .54, .62][ebene]; let u = 0, o = F.length; while (u < o) { const m = (u + o) >> 1; if (F[m] < ab) u = m + 1; else o = m; }
    return F.splice(Math.max(0, Math.min(u, F.length - n)), n);
  };
  // Gleichlauf: Teilchen eines Zeichens wandern gemeinsam, sonst fransen die Ränder der Schrift aus. Beim Auflösen bekommt jedes wieder seinen eigenen Takt
  function gleichlauf(s) { s.gleichlauf = new Set(); const alt = s.allesLoesen; s.allesLoesen = function () { for (const i of s.gleichlauf) s.d[6][i * 3] = Math.random(); s.gleichlauf.clear(); alt.call(s); }; }
  const schreiben = (s, i, P, q, spin, id) => { s.d[6][i * 3] = .37 + Math.random() * .003; s.gleichlauf.add(i); const [, B, N, , Cb, T, M] = s.d; B[i*4] = P[q]; B[i*4+1] = P[q+1]; B[i*4+2] = P[q+2]; B[i*4+3] = spin; N[i*3] = P[q+3]; N[i*3+1] = P[q+4]; N[i*3+2] = P[q+5]; Cb[i*4] = P[q+6]; Cb[i*4+1] = P[q+7]; Cb[i*4+2] = P[q+8]; Cb[i*4+3] = P[q+9]; T[i*4+3] = P[q+10]; M[i*3+1] = id; M[i*3+2] = 0; };
  // Wie s.teil, aber mit Ebene und Herkunft: aus = P-Liste, aus deren Teilchen die neuen herausfliegen
  Z.setze = function (P, o = {}) {
    const s = this.s, n0 = P.length / 11, liste = this.nimm(Math.round(n0), o.ebene), n = liste.length, id = o.id || s.naechste++, st = ruhig(), [A, , , Ca, , T] = s.d, aus = o.aus && o.aus.length ? o.aus : null, m = aus ? aus.length / 11 : 0;
    liste.forEach((i, k) => {
      const q = Math.floor(k * n0 / n) * 11, r = o.reihe ? o.reihe(P, q, k / n) : k / n, w = st ? 0 : (o.warten || 0) + (o.zug || 0) * r + Math.random() * (aus ? .06 : .12), d = st ? .01 : (o.dauer || .9) * (aus ? .92 + Math.random() * .16 : .75 + Math.random() * .5);
      if (aus) { const h = Math.floor(k / n * m) * 11; A[i*3] = aus[h]; A[i*3+1] = aus[h+1]; A[i*3+2] = aus[h+2]; for (let e = 0; e < 4; e++) Ca[i*4+e] = aus[h+6+e]; T[i*4] = s.zeit + w; T[i*4+1] = d; T[i*4+2] = aus[h+10]; }
      else s.starten(i, w, d);
      schreiben(s, i, P, q, o.spin || 0, id);
    });
    s.dirty = true; return { id, liste, P };
  };
  // Vorhandene Teilchen fliegen an neue Plätze
  Z.umziehen = function (liste, P, o = {}) { const s = this.s, n = liste.length, m = P.length / 11, st = ruhig(); liste.forEach((i, k) => { const q = Math.floor(k * m / n) * 11, r = o.reihe ? o.reihe(P, q, k / n) : k / n; s.starten(i, st ? 0 : (o.warten || 0) + (o.zug || 0) * r, st ? .01 : (o.dauer || .9)); schreiben(s, i, P, q, o.spin || 0, o.id || s.d[6][i*3+1]); }); s.dirty = true; };
  // Teilchen zurück in den Vorrat. sofort: ohne Abschied, weil eine Kopie schon übernommen hat
  Z.loesen = function (liste, sofort) { const s = this.s; for (const i of liste) { s.alsStaub(i, sofort ? 0 : Math.random() * .2, sofort ? .01 : .7); if (sofort) s.d[4][i*4+3] = 0; s.d[6][i*3] = Math.random(); s.gleichlauf.delete(i); s.frei.push(i); } s.frei.sort((a, b) => a - b); this.sortiert = s.frei; s.dirty = true; };
  // Antippen: hebt mehrere zusammengehörige Teile gemeinsam hervor (z. B. h in der Figur und in jeder Formel)
  Z.antippbar = function (t) {
    const id = this.s.naechste++; this.treffer.push({ id, name: t.name || '', wert: t.wert || '', info: t.info, d: t.d, kurve: t.kurve, werte: (X) => { this.gruppe(id, t.teile ? t.teile() : []); return t.werte ? t.werte(X) : { name: t.name || '', wert: t.wert || '', info: t.info }; } }); return this.treffer[this.treffer.length - 1];
  };
  Z.gruppe = function (id, listen) { const M = this.s.d[6]; if (this.umgefaerbt && this.umgefaerbt.s === this.sortiert) for (const [i, alt] of this.umgefaerbt.m) if (M[i*3+1] > 0) M[i*3+1] = alt; const m = new Map(); for (const l of listen) for (const i of l) { if (!m.has(i)) m.set(i, M[i*3+1]); M[i*3+1] = id; } this.umgefaerbt = { s: this.sortiert, m }; this.s.dirty = true; };

  // ---------- Striche ----------
  const scheibe = (P, x, y, c, g, a = 1) => P.push(x, y, 0, 0, 0, 0, c[0], c[1], c[2], a, g);
  // Glatter Strich: eine Perlenkette aus dicht überlappenden Scheiben, darum ohne Streifen
  function zug(P, pts, c, dick, a = 1) {
    const ab = Math.max(.45, dick * .24); let rest = 0;
    for (let i = 0; i < pts.length - 1; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], L = Math.hypot(x1 - x0, y1 - y0); if (!L) continue; let t = rest; for (; t <= L; t += ab) scheibe(P, x0 + (x1 - x0) * t / L, y0 + (y1 - y0) * t / L, c, dick * 1.08, a); rest = t - L; }
    const e = pts[pts.length - 1]; scheibe(P, e[0], e[1], c, dick * 1.08, a);
  }
  Z.linienzug = zug; Z.punktScheibe = scheibe;
  Z.strich = function (P, a, b, c, dick = 2.6) {
    if (this.w.form === 2) { zug(P, [a, b], c, dick); return; }
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.max(3, Math.ceil(dick / .8)), n = Math.max(2, Math.ceil(L * k * .75)), nx = -(b[1] - a[1]) / (L || 1), ny = (b[0] - a[0]) / (L || 1);
    for (let i = 0; i < n; i++) { const t = i / (n - 1), q = ((i * 2 % k) / (k - 1) - .5) * dick; P.push(a[0] + (b[0] - a[0]) * t + nx * q, a[1] + (b[1] - a[1]) * t + ny * q, 0, 0, 0, 0, ...c, 1, 1.7); }
  };
  Z.abstandStrecke = (X, Y, a, b) => { const l = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2 || 1, t = Math.max(0, Math.min(1, ((X - a[0]) * (b[0] - a[0]) + (Y - a[1]) * (b[1] - a[1])) / l)); return Math.hypot(X - a[0] - t * (b[0] - a[0]), Y - a[1] - t * (b[1] - a[1])); };

  // ---------- Buchstaben ----------
  // Jedes Teilchen sitzt im Schwerpunkt der Tinte seiner Zelle und ist so groß wie die Tinte darin. Das gibt glatte Ränder.
  const lade = document.createElement('canvas'), lx = lade.getContext('2d', { willReadFrequently: true }), LAGER = new Map(), FEIN = 4;
  function buchstaben(str, px, schief, gew) {
    const key = `${str}|${px}|${schief}|${gew}`; if (LAGER.has(key)) return LAGER.get(key); if (LAGER.size > 600) LAGER.clear();
    const f = `${gew} ${px}px Overpass, sans-serif`; lx.font = f; const b = lx.measureText(str).width, st = Math.max(.56, Math.min(.95, px * .029)), k = FEIN / st, W = Math.ceil((b + px * .5) * k), H = Math.ceil(px * 1.5 * k);
    lade.width = W; lade.height = H; lx.setTransform(k, 0, schief ? -k * .19 : 0, k, px * .15 * k, px * 1.1 * k); lx.font = f; lx.lineJoin = 'round'; lx.fillText(str, 0, 0); if (gew < 700) { lx.lineWidth = px * .022; lx.strokeText(str, 0, 0); }
    const d = lx.getImageData(0, 0, W, H).data, q = [];
    for (let X = 0; X + FEIN <= W; X += FEIN) for (let Y = 0; Y + FEIN <= H; Y += FEIN) { let s = 0, sx = 0, sy = 0; for (let i = 0; i < FEIN; i++) for (let j = 0; j < FEIN; j++) { const a = d[((Y + j) * W + X + i) * 4 + 3]; s += a; sx += a * (i + .5); sy += a * (j + .5); } const v = s / (255 * FEIN * FEIN); if (v > .1) q.push((X + sx / s) / k - px * .15, (Y + sy / s) / k - px * 1.1, st * 1.62 * Math.sqrt(v)); }
    const r = { b, q }; LAGER.set(key, r); return r;
  }
  // Zeile Text. x/y: Grundlinie. aus: links | mitte | rechts. Gibt die Breite zurück
  // F_H: Was nach dem Unterstrich kommt, steht klein und tief
  const wortB = (z, str, px, o) => { let b = 0; for (const [i, t] of teileTief(str).entries()) b += buchstaben(t, i % 2 ? px * .68 : px, !!o.schief, o.gew || 400).b; return b; }, teileTief = (str) => { const m = /^(.*?[A-Za-zα-ωΑ-Ω])_([A-Za-z0-9]{1,4})(.*)$/.exec(str); return m ? [m[1], m[2], ...teileTief(m[3])] : [str]; };
  const altBreite = Z.breite; Z.breite = function (str, px, gew) { return typeof str === 'string' && str.includes('_') ? teileTief(str).reduce((b, t, i) => b + altBreite.call(this, t, i % 2 ? px * .68 : px, gew), 0) : altBreite.call(this, str, px, gew); };
  Z.wort = function (P, str, x, y, o = {}) { if (str.includes('_') && teileTief(str).length > 1) { const px = o.px || 15, b = wortB(this, str, px, o); let X = o.aus === 'mitte' ? x - b / 2 : o.aus === 'rechts' ? x - b : x; teileTief(str).forEach((t, i) => { if (t) X += this.wort(P, t, X, y + (i % 2 ? px * .2 : 0), { ...o, aus: '', px: i % 2 ? px * .68 : px }); }); return b; } const g = buchstaben(str, o.px || 15, !!o.schief, o.gew || 400), c = o.farbe || this.farbeOder(null), x0 = o.aus === 'mitte' ? x - g.b / 2 : o.aus === 'rechts' ? x - g.b : x; for (let i = 0; i < g.q.length; i += 3) scheibe(P, x0 + g.q[i], y + g.q[i + 1], c, g.q[i + 2]); return g.b; };

  // ---------- Formelsatz ----------
  // Knoten: 'text' | {in,ton,slot,n} | {t,ton} | [..Reihe] | {bruch:[oben,unten]} | {wurzel,grad} | {hoch:[b,h]} | {tief:[b,t]} | {klammer} | {betrag} | {vz:'−'}
  // Ergebnis: { b, auf, ab, mal(G, x, y) }; mal legt Zeichen { key, P, slot, n } in G ab, damit sie einzeln fliegen können
  const FUNK = /^(sin|cos|tan|ln|log|exp)$/;
  const zerteilen = (s) => [...s.matchAll(/\d+(?:[.,]\d+)*|[a-zäöüß]{2,}(?:[ -][a-zäöüß]+)*|[^\s]/gi)].map((m) => m[0]);
  const PRODUKT = /^(?:ab|ac|bc|abc|xy|[abcm][xy]|pq|gh|rh)$/, flach = (k) => (Array.isArray(k) ? k.flatMap(flach) : typeof k === 'string' ? zerteilen(k).flatMap((e) => (PRODUKT.test(e) ? [...e] : [e])) : [k]);
  Z.satz = function (k, px, c, o = {}) {
    c = c || this.farbeOder(null); const st = px * .078, mitte = px * .315, leg = (G, key, P) => G.push({ key, P, slot: o.slot, n: o.n });
    const streich = (key, b, f) => ({ b, auf: mitte + px * .2, ab: 0, mal: (G, x, y) => { const P = []; f(P, x, y - mitte); leg(G, key, P); } });
    if (k && typeof k === 'object' && !Array.isArray(k)) {
      if (k.in !== undefined || k.t !== undefined) return this.satz(k.in !== undefined ? k.in : k.t, px, k.ton == null ? c : this.farbeOder(k.ton), { slot: k.slot || o.slot, n: k.n || o.n });
      if (k.vz) { const r = this.satz([k.vz], px, c, o); return { ...r, b: r.b + px * .05 }; }
      if (k.bruch) { const q = Math.max(13, px * .84), a = this.satz(k.bruch[0], q, c, o), b = this.satz(k.bruch[1], q, c, o), w = Math.max(a.b, b.b) + px * .24, l = px * .17; return { b: w + px * .16, auf: mitte + l + a.ab + a.auf, ab: b.auf + b.ab + l - mitte, mal: (G, x, y) => { x += px * .08; a.mal(G, x + (w - a.b) / 2, y - mitte - l - a.ab); const P = []; zug(P, [[x, y - mitte], [x + w, y - mitte]], c, st * .9); leg(G, 'bruchstrich', P); b.mal(G, x + (w - b.b) / 2, y - mitte + l + b.auf); } }; }
      if (k.hoch) { const a = this.satz(k.hoch[0], px, c, o), b = this.satz(k.hoch[1], Math.max(12.5, px * .64), c, o), h = Math.max(px * .4, a.auf - b.auf * .5); return { b: a.b + b.b + px * .07, auf: Math.max(a.auf, h + b.auf), ab: a.ab, mal: (G, x, y) => { a.mal(G, x, y); b.mal(G, x + a.b + px * .05, y - h); } }; }
      if (k.tief) { const a = this.satz(k.tief[0], px, c, o), b = this.satz(k.tief[1], Math.max(12, px * .56), c, o); return { b: a.b + b.b + px * .03, auf: a.auf, ab: px * .2, mal: (G, x, y) => { a.mal(G, x, y); b.mal(G, x + a.b + px * .02, y + px * .16); } }; }
      if (k.wurzel !== undefined) { const a = this.satz(k.wurzel, px, c, o), gr = k.grad ? this.satz(k.grad, Math.max(11, px * .5), c, o) : null, g0 = gr ? Math.max(0, gr.b - px * .2) : 0, v = px * .5, leer = k.wurzel === ' '; return { b: g0 + v + a.b + px * (leer ? 0 : .14), auf: a.auf + px * .22, ab: a.ab + px * .04, mal: (G, x, y) => { const oben = y - a.auf - px * .17, u = y + a.ab + px * .02, P = []; if (gr) gr.mal(G, x, y - px * .46); x += g0; zug(P, [[x + px * .03, y - px * .27], [x + px * .13, y - px * .33], [x + px * .27, u], [x + v * .92, oben], [x + v + a.b + px * (leer ? .18 : .08), oben]], c, st * .92); leg(G, 'wurzel', P); a.mal(G, x + v + px * .02, y); } }; }
      const a = this.satz(k.klammer !== undefined ? k.klammer : k.betrag, px, c, o), auf = Math.max(a.auf, px * .74) + px * .05, ab = Math.max(a.ab, px * .06) + px * .06, v = px * .2, rund = k.klammer !== undefined;
      return { b: a.b + v * 2 + px * .12, auf, ab, mal: (G, x, y) => { const seite = (X, r) => { const P = [], pts = []; for (let i = 0; i <= 18; i++) { const t = i / 18; pts.push([X + (rund ? r * Math.pow(2 * t - 1, 2) * v * .72 : 0), y - auf + (auf + ab) * t]); } zug(P, pts, c, st * .9); return P; }; x += px * .05; leg(G, rund ? '(' : '|', seite(x + (rund ? 0 : v * .5), 1)); a.mal(G, x + v, y); leg(G, rund ? ')' : '|', seite(x + v * 2 + a.b, -1)); } };
    }
    if (Array.isArray(k) || zerteilen(k).length !== 1) {
      const q = flach(k), S = []; let b = 0, vor = null; const art = (e) => (typeof e !== 'string' ? (e.vz ? 'vz' : e.t !== undefined && typeof e.t === 'string' ? art(e.t) : 'ding') : /^[=≈]$/.test(e) ? 'gl' : /^[+−·:±|]$/.test(e) ? 'op' : /^[,;]$/.test(e) ? 'komma' : /^\d/.test(e) ? 'zahl' : FUNK.test(e) ? 'fn' : e.length > 1 ? 'wort' : 'var');
      for (const e of q) { let r = art(e); if (r === 'op' && (vor === null || vor === 'op' || vor === 'gl') && e !== '·' && e !== ':') r = 'vz'; const l = { gl: .3, op: .24, komma: 0, wort: .26, ding: 0 }[r] || 0, re = { gl: .3, op: .24, komma: .45, wort: .26, fn: .08, vz: .04 }[r] || 0; const s = this.satz(e, px, c, o); if (typeof e === 'string' && /^[²³°]/.test(e) && vor !== null) b -= S.re || 0; else if (vor !== null) b += px * Math.max(l, vor === 'zahl' && r !== 'zahl' ? .03 : 0); S.push([s, b]); b += s.b + px * re; vor = r; S.re = px * re; }
      b -= S.re || 0; return { b, auf: Math.max(px * .5, ...S.map(([s]) => s.auf)), ab: Math.max(0, ...S.map(([s]) => s.ab)), mal: (G, x, y) => { for (const [s, d] of S) s.mal(G, x + d, y); } };
    }
    k = k.trim(); const w = px * .5;
    if (k === '') return { b: px * .3, auf: px * .6, ab: 0, mal: () => {} };
    if (k === '−') return streich(k, w, (P, x, y) => zug(P, [[x, y], [x + w, y]], c, st));
    if (k === '+' || k === '±') return streich(k, w, (P, x, y) => { const h = k === '±' ? px * .09 : 0; zug(P, [[x, y - h], [x + w, y - h]], c, st); zug(P, [[x + w / 2, y - h - w / 2], [x + w / 2, y - h + w / 2]], c, st); if (h) zug(P, [[x, y + w * .5 + px * .07], [x + w, y + w * .5 + px * .07]], c, st); });
    if (k === '=') return streich(k, w, (P, x, y) => { for (const h of [-.1, .1]) zug(P, [[x, y + h * px], [x + w, y + h * px]], c, st); });
    if (k === '≈') return streich(k, w, (P, x, y) => { for (const h of [-.11, .11]) zug(P, Array.from({ length: 17 }, (_, i) => [x + w * i / 16, y + h * px - Math.sin(i / 16 * TAU) * px * .055]), c, st); });
    if (k === '|') return { b: px * .06, auf: px * .74, ab: px * .06, mal: (G, x, y) => { const P = []; zug(P, [[x + px * .03, y - px * .7], [x + px * .03, y + px * .06]], c, st * .8); leg(G, k, P); } };
    if (k === '·') return streich(k, px * .12, (P, x, y) => scheibe(P, x + px * .06, y, c, px * .15));
    if (k === ':') return streich(k, px * .12, (P, x, y) => { for (const h of [-.15, .15]) scheibe(P, x + px * .06, y + h * px, c, px * .14); });
    const schief = /^[a-z]$/i.test(k), g = buchstaben(k, px, schief, o.gew || 400);
    return { b: g.b + (schief ? px * .05 : 0), auf: px * (/^[acemnorsuvwxz]$/.test(k) ? .56 : .74), ab: /[gjpqyß,;]/.test(k) ? px * .2 : px * .02, mal: (G, x, y) => { const P = []; this.wort(P, k, x, y, { px, schief, farbe: c }); leg(G, k, P); } };
  };

  // ---------- Formelzeilen, die sich ineinander verwandeln ----------
  // Woher jedes neue Zeichen kommt: gleiches Zeichen der Zeile davor, sonst aus dem, was dort übrig bleibt
  function herkunft(neu, alt) {
    const frei = new Set(alt), aus = new Map(), nimm = (g, f) => { for (const q of frei) if (f(q)) { aus.set(g, q.P); frei.delete(q); return true; } return false; };
    for (const g of neu) if (g.slot) { const q = alt.filter((e) => (e.slot || e.n) === g.slot); if (q.length) { aus.set(g, q.flatMap((e) => e.P)); q.forEach((e) => frei.delete(e)); } }
    for (const g of neu) if (!aus.has(g)) nimm(g, (q) => q.key === g.key && q.seite === g.seite); for (const g of neu) if (!aus.has(g)) nimm(g, (q) => q.key === g.key && q.seite !== 'op');
    const rest = {}; for (const g of neu) if (!aus.has(g)) { const s = g.seite; if (!rest[s]) { let q = [...frei].filter((e) => e.seite === s || e.seite === 'op'); if (!q.length) q = alt.filter((e) => e.seite === s); if (!q.length) q = alt; rest[s] = q.flatMap((e) => e.P); } aus.set(g, rest[s]); }
    return aus;
  }
  Z.zeichenSetzen = function (G, aus, o = {}) { const n = G.length; G.forEach((g, i) => { const q = aus && aus.get(g); g.liste = this.setze(g.P, { ebene: 3, aus: q, warten: (o.warten || 0) + (q ? .25 : .4) * i / n, zug: q ? .05 : .1, dauer: q ? .95 : .6, id: o.id }).liste; }); };

  // ---------- Formelstapel: Zeilen stehen am Gleichheitszeichen untereinander wie im Heft ----------
  Z.zeileMessen = function (z, px) {
    const c = (t) => (t == null ? null : this.ton(t));
    if (z.ganz) { const g = this.satz(z.ganz, px * (z.kleiner || 1.22)); return { px, g, auf: g.auf, ab: g.ab + px * .34, b: g.b }; }
    const L = this.satz(z.l, px, c(z.fl)), R = this.satz(z.r, px, c(z.fr)), V = z.vorher && this.satz(z.vorher, px), O = z.op && this.satz(z.op, px * .86, hex(this.w.leise));
    return { px, L, R, V, O, auf: Math.max(L.auf, R.auf, O ? O.auf : 0, V ? V.auf : 0), ab: Math.max(L.ab, R.ab, O ? O.ab : 0, V ? V.ab : 0) };
  };
  Z.stapelMessen = function (zeilen, px) {
    const m = zeilen.map((z) => this.zeileMessen(z, px)), gl = px * 1.1, sp = {};
    m.forEach((q, i) => { if (q.g) return; const n = zeilen[i].gruppe || 0, s = sp[n] = sp[n] || { l: 0, r: 0, o: 0 }; s.l = Math.max(s.l, q.L.b); s.r = Math.max(s.r, q.R.b, q.V ? q.V.b : 0); if (q.O) s.o = Math.max(s.o, q.O.b + px * 1.1); });
    const S = Object.values(sp), B = this.r - this.l, l = Math.max(0, ...S.map((s) => s.l)), r = Math.max(0, ...S.map((s) => s.r + s.o));
    for (const s of S) s.x = l + gl + r <= B ? -(l + gl + r) / 2 + l : -(s.l + gl + s.r + s.o) / 2 + s.l;
    m.forEach((q, i) => { if (q.g) { q.x = -q.g.b / 2; return; } const s = sp[zeilen[i].gruppe || 0]; q.x = s.x; q.xo = s.x + gl + s.r + px * .55; });
    const breit = Math.max(0, ...S.map((s) => s.l + gl + s.r + s.o), ...m.map((q) => (q.g ? q.g.b : 0))), luft = px * .5;
    return { m, px, breit, luft, hoch: m.reduce((s, q) => s + q.auf + q.ab, 0) + luft * (m.length - 1) };
  };
  // Größte Schrift, bei der alles passt. Passt es auch klein nicht, rücken die Zeilen später nach oben weg
  Z.stapelAnfang = function (zeilen, oben, unten, max = 27, min = 19) {
    const B = this.r - this.l; let s;
    for (let px = max; px >= min; px--) { s = this.stapelMessen(zeilen, px); if (s.hoch <= unten - oben && s.breit <= B) break; }
    for (let px = min - 1; s.breit > B && px >= 12; px--) s = this.stapelMessen(zeilen, px);
    const rollt = s.hoch > unten - oben; this.stapel = { ...s, zeilen, oben, unten, rollt, y: oben };
    if (!rollt) { const z = Math.min((unten - oben - s.hoch) / (zeilen.length + 1), s.px * .35); this.stapel.luft += z; this.stapel.y = oben + (unten - oben - s.hoch - z * (zeilen.length - 1)) / 2; }
  };
  Z.zeileZeigen = function (i) {
    const S = this.stapel, z = S.zeilen[i], q = S.m[i], h = q.auf + q.ab, weg = [];
    if (S.rollt && S.y + h > S.unten) {   // Platz schaffen: alte Zeilen wandern hoch, die oberste löst sich auf
      const da = S.zeilen.slice(0, i).map((e, j) => [e, S.m[j]]).filter(([, g]) => !g.weg); let d = S.y + h - S.unten;
      for (const [, g] of da) if (g.y - g.auf - d < S.oben - 1) d = Math.max(d, g.y + g.ab + S.luft - S.oben);
      for (const [e, g] of da) { const alle = [...e.G, ...(e.Ro || [])]; if (g.y - g.auf - d < S.oben - 1) { g.weg = true; weg.push(...alle); continue; } g.y -= d; for (const c of alle) { const P = c.P.slice(); for (let k = 1; k < P.length; k += 11) P[k] -= d; c.P = P; this.umziehen(c.liste, P, { dauer: .6 }); } }
      S.y -= d;
    }
    const y = S.y + q.auf; q.y = y; S.y += h + S.luft;
    const alt = i ? S.zeilen[i - 1].G.concat(S.zeilen[i - 1].Ro || []) : this.titelG || [], G = [], teil = (s, x, seite) => { const a = G.length; s.mal(G, x, y); for (let k = a; k < G.length; k++) G[k].seite = seite; };
    if (z.ganz) teil(q.g, q.x, 'r'); else { teil(q.L, q.x - q.L.b, 'l'); teil(this.satz('=', q.px), q.x + q.px * .3, '='); teil(q.V || q.R, q.x + q.px * 1.1, 'r'); }
    this.zeichenSetzen(G, alt.length ? herkunft(G, alt) : null); z.G = G;
    if (z.ergebnis) {   // doppelt unterstrichen, wie in der Schule
      const P = [], b = q.g.b * .5 + q.px * .15, u = y + q.g.ab + q.px * .16; for (const d of [0, q.px * .16]) zug(P, [[-b, u + d], [b, u + d]], this.ton(1), q.px * .07);
      z.Ro = [{ P, key: 'strich', seite: 'op', liste: this.setze(P, { ebene: 1, zug: .5, dauer: .5, warten: .8, reihe: (p, k) => (p[k] + b) / (2 * b) }).liste }];
    }
    for (const c of weg) this.loesen(c.liste);
    const lang = z.klar.length > 30;   // lange Formeln sind oben hervorgehoben, als Klartext wären sie unlesbar
    this.antippbar({ name: lang ? '' : z.name, wert: lang ? z.name : z.klar, info: z.info, teile: () => [...z.G, ...(z.Ro || [])].map((g) => g.liste).concat((z.mit || []).flatMap((n) => this.mitglieder[n] || [])), d: (X, Y) => (!q.weg && Y > q.y - q.auf - S.luft / 2 && Y < q.y + q.ab + S.luft / 2 ? 8 : 999) });
  };
  // Aus „−b ± √…“ werden in derselben Zeile die Zahlen
  Z.zeileEinsetzen = function (i) {
    const S = this.stapel, z = S.zeilen[i], q = S.m[i], G = [], bleibt = z.G.filter((g) => g.seite !== 'r'), r = z.G.filter((g) => g.seite === 'r'), davor = i ? S.zeilen[i - 1].G : [];
    q.R.mal(G, q.x + q.px * 1.1, q.y); G.forEach((g) => { g.seite = 'r'; }); const aus = herkunft(G, r);
    for (const g of G) if (g.slot && !S.m[i - 1].weg) { const v = davor.filter((e) => e.n === g.slot); if (v.length) aus.set(g, v.flatMap((e) => e.P)); }
    this.zeichenSetzen(G, aus); for (const g of r) this.loesen(g.liste, true); z.G = bleibt.concat(G);
  };
  Z.opZeigen = function (i) {
    const S = this.stapel, z = S.zeilen[i], q = S.m[i], G = [], P = []; if (!q.O || q.weg) return;
    q.O.mal(G, q.xo + q.px * .35, q.y); zug(P, [[q.xo, q.y - q.px * .78], [q.xo, q.y + q.px * .2]], hex(this.w.leise), q.px * .05); G.push({ P, key: 'trenner' });
    G.forEach((g) => { g.seite = 'op'; }); this.zeichenSetzen(G, null); z.Ro = G;
  };

  // ---------- Überschrift der Rechnung: die Aufgabe selbst, in den Farben der beiden Kurven ----------
  Z.titelZeigen = function (k) {
    let px = this.u - this.o > 360 ? 29 : 26, q; do q = this.satz(k, px--); while (q.b > this.r - this.l && px > 13);
    const G = [], y = this.o - 14 + q.auf; q.mal(G, this.l, y); this.zeichenSetzen(G, null);
    const g = G.findIndex((e) => e.key === '='); G.forEach((e, i) => { e.seite = g < 0 || i > g ? 'r' : i === g ? '=' : 'l'; }); this.titelG = G; this.o = y + q.ab + 14;
  };

  // ==================== 4 Zeichnen ====================
  // ---------- Figuren ----------
  // kopf: { art:'mathe', raum:[x0,y0,x1,y1] (y nach oben), anteil: Höhe der Figur 0..1, formeln: Anzahl, worte: Überschrift }
  Z.matheAnfang = function () {
    const k = this.k; this.stapel = this.titelG = this.formelAlt = this.umgefaerbt = null; this.mitglieder = {}; this.schilder = []; this.striche = []; this.belegt = [];
    if (k.worte) { const px = this.u - this.o > 300 ? 29 : 25; let y = this.o - 14 + px * .78; for (const t of this.umbrechen(k.worte, px, 800, this.r - this.l)) { const P = []; this.wort(P, t, this.l, y, { px, gew: 800 }); this.setze(P, { ebene: 3, zug: .4, dauer: .9 }); y += px * 1.14; } this.o = y - px * .78 + 8; }
    if (!k.raum) return; const [x0, y0, x1, y1] = k.raum, h = (this.u - this.o) * (k.anteil || .5), m = Math.min((this.r - this.l) / (x1 - x0), h / (y1 - y0)), mx = (x0 + x1) / 2, my = (y0 + y1) / 2, cy = this.o + h / 2;
    this.G = (p) => [(p[0] - mx) * m, cy - (p[1] - my) * m]; this.gm = m; this.fy = this.o + h + 12; this.fh = (this.u - this.fy) / ((k.formeln || 3) + .4);
  };
  Z.strecke = function (k) {
    const P = [], a = this.G(k.von), b = this.G(k.nach), c = this.farbeOder(k.ton), L = [];
    this.strich(P, a, b, c, k.dick || 2.8); L.push(this.setze(P, { zug: .7, dauer: .8 }).liste);
    this.striche.push([a, b]); if (k.text && this.k.ki) this.schilder.push({ text: k.text, c, L, a, b, v: k.versatz || [10, 0] });
    else if (k.text) { const T = [], v = k.versatz || [10, 0]; this.wort(T, k.text, (a[0] + b[0]) / 2 + v[0], (a[1] + b[1]) / 2 + v[1] + 8, { px: 23, farbe: c, schief: true, aus: v[0] < 0 ? 'rechts' : v[0] === 0 ? 'mitte' : 'links' }); L.push(this.setze(T, { ebene: 3, zug: .2, dauer: .8 }).liste); }
    if (k.name) this.antippbar({ name: k.kurz, wert: k.name, info: k.info, teile: () => L, d: (X, Y) => this.abstandStrecke(X, Y, a, b) });
  };
  Z.vieleck = function (k) {
    const P = [], q = k.ecken.map((e) => this.G(e)), xs = q.map((e) => e[0]), ys = q.map((e) => e[1]);
    const drin = (x, y) => { let d = false; for (let i = 0, j = q.length - 1; i < q.length; j = i++) if (q[i][1] > y !== q[j][1] > y && x < (q[j][0] - q[i][0]) * (y - q[i][1]) / (q[j][1] - q[i][1]) + q[i][0]) d = !d; return d; };
    this.fuellen(P, Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys), this.ton(k.ton), (x, y) => (drin(x, y) ? (k.dichte || .16) : 0)); this.setze(P, { ebene: 0, zug: .5, dauer: .9 });
  };
  // Wörter an einer Figur stellen sich erst auf, wenn alle Linien da sind: jedes sucht den freien Platz neben seiner Linie
  Z.fertig = function () {
    const S = this.schilder; if (this.art !== 'mathe' || !S || !S.length) return; this.schilder = []; const belegt = this.belegt;
    const M = [0, 1].map((i) => this.striche.reduce((s, q) => s + q[0][i] + q[1][i], 0) / (2 * this.striche.length || 1));
    const schneidet = (a, b, r) => { let t0 = 0, t1 = 1; for (const i of [0, 1]) { const d = b[i] - a[i]; if (Math.abs(d) < 1e-6) { if (a[i] < r[i] || a[i] > r[i + 2]) return false; continue; } const u = (r[i] - a[i]) / d, v = (r[i + 2] - a[i]) / d; t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v)); } return t0 <= t1; };
    for (const s of S) {
      let px = 22, best = null; for (; px >= 16 && !(best && best.k < 60); px -= 3) {
        const bb = this.breite(s.text, px, 400) / 2 + 2, hh = px * .46, O = [];
        if (s.bogen) { const [m, w, r] = s.bogen; for (const d of [0, 8, 18, 30, 44, 60, 80]) for (const z of [0, .3, -.3, .7, -.7, Math.PI]) { const n = [Math.cos(w + z), -Math.sin(w + z)], e = r + 5 + Math.abs(n[0]) * bb + Math.abs(n[1]) * hh + d; O.push([m[0] + n[0] * e, m[1] + n[1] * e, d * .6 + Math.abs(z) * 14]); } }
        else {
          const dx = s.b[0] - s.a[0], dy = s.b[1] - s.a[1], l = Math.hypot(dx, dy) || 1, n = [-dy / l, dx / l], mx = (s.a[0] + s.b[0]) / 2 - M[0], my = (s.a[1] + s.b[1]) / 2 - M[1], weit = Math.abs(n[0]) * bb + Math.abs(n[1]) * hh + 7;
          for (const t of [.5, .35, .65, .2, .8, .05, .95]) for (const z of [1, -1]) for (const d of [0, 10, 24]) O.push([s.a[0] + dx * t + n[0] * (weit + d) * z, s.a[1] + dy * t + n[1] * (weit + d) * z, Math.abs(t - .5) * 22 + d * .7 + (z * (n[0] * mx + n[1] * my) < -1 ? 7 : 0) + (z * (n[0] * s.v[0] + n[1] * s.v[1]) < 0 ? 5 : 0)]);
          const e = Math.abs(dx / l) * bb + Math.abs(dy / l) * hh + 9; O.push([s.a[0] - dx / l * e, s.a[1] - dy / l * e, 16], [s.b[0] + dx / l * e, s.b[1] + dy / l * e, 16]);
        }
        for (const [x, y, grund] of O) {
          const q = [x - bb, y - hh, x + bb, y + hh]; let k = grund + (22 - px) * 3; if (q[0] < this.l || q[2] > this.r || q[1] < this.o - 12 || q[3] > this.fy + 4) k += 300;
          for (const [a, b] of this.striche) if (schneidet(a, b, q)) k += 70; for (const b of belegt) if (q[0] < b[2] + 4 && q[2] > b[0] - 4 && q[1] < b[3] + 2 && q[3] > b[1] - 2) k += 160;
          if (!best || k < best.k) best = { k, x, y, q, px };
        }
      }
      belegt.push(best.q); const T = []; this.wort(T, s.text, best.x, best.y + best.px * .34, { px: best.px, farbe: s.c, schief: true, aus: 'mitte' }); s.L.push(this.setze(T, { ebene: 3, zug: .2, dauer: .8 }).liste);
    }
  };
  const kurveF = (f) => { try { const q = erkennen('y = ' + String(f).replace(/^\s*(y|f\(x\))\s*=/i, '')); return q && q.art === 'funktion' ? rechner(q.A) : null; } catch (e) { return null; } };
  Z.figurKurve = function (k) {   // Funktion in einer Figur: rechnet selbst, damit sie glatt und richtig ist
    const lebt = this.R && this.R.length && this.R.some((r) => new RegExp(`\\b${r.id}\\b`).test(k.f)), fein = lebt && window.Formel.bauen(String(k.f).replace(/^\s*(y|f\(x\))\s*=/i, '').replace(/(\d)(?=[a-z(])/gi, '$1*'), ['x', ...this.R.map((r) => r.id)]), f = fein ? (x) => fein({ ...this.W, x }) : kurveF(k.f); if (!f) return; const [x0, y0, x1, y1] = this.k.raum, c = this.farbeOder(k.ton), P = [], L = [], alle = []; let zugJetzt = [];
    for (let i = 0; i <= 160; i++) { const x = x0 + (x1 - x0) * i / 160, y = f(x); if (Number.isFinite(y) && y >= y0 && y <= y1) zugJetzt.push(this.G([x, y])); else { if (zugJetzt.length > 1) alle.push(zugJetzt); zugJetzt = []; } } if (zugJetzt.length > 1) alle.push(zugJetzt); if (!alle.length) return;
    for (const q of alle) { zug(P, q, c, 2.8); for (let i = 0; i < q.length - 1; i += 4) this.striche.push([q[i], q[Math.min(q.length - 1, i + 4)]]); } const kl = this.setze(P, { zug: .9, dauer: .8 }).liste; L.push(kl);
    if (fein) this.lebend.push(() => {   // Regler: dieselben Teilchen verteilen sich neu auf der Kurve, gleichmäßig nach Länge
      const s = this.s, B = s.d[1], Cb = s.d[4], n = kl.length, N = 240, Q = [], S = [0]; for (let i = 0; i <= N; i++) { const x = x0 + (x1 - x0) * i / N, y = f(x), innen = Number.isFinite(y) && y >= y0 && y <= y1; Q.push([...this.G([x, Math.max(y0, Math.min(y1, Number.isFinite(y) ? y : y1))]), innen]); if (i) S.push(S[i - 1] + (innen || Q[i - 1][2] ? Math.hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1]) : 0)); }
      const ganz = S[N] || 1; let j = 0; for (let q = 0; q < n; q++) { const l = (q + .5) / n * ganz; while (j < N - 1 && S[j + 1] < l) j++; const u = (l - S[j]) / (S[j + 1] - S[j] || 1), dx = Q[j + 1][0] - Q[j][0], dy = Q[j + 1][1] - Q[j][1], d = Math.hypot(dx, dy) || 1, v = ((q * .618034) % 1 - .5) * 2.4, i = kl[q]; B[i * 4] = Q[j][0] + dx * u - dy / d * v; B[i * 4 + 1] = Q[j][1] + dy * u + dx / d * v; Cb[i * 4 + 3] = S[N] ? 1 : 0; } s.neu.add(1); s.neu.add(4);
    });
    if (k.text) { const q = alle[alle.length - 1], n = q.length; this.schilder.push({ text: k.text, c, L, a: q[Math.max(0, Math.round(n * .72) - 4)], b: q[Math.min(n - 1, Math.round(n * .72) + 4)], v: [10, 0] }); }
    if (k.name) this.antippbar({ name: '', wert: k.name, info: k.info, teile: () => L, d: (X, Y) => Math.min(...alle.flat().map((p) => Math.hypot(X - p[0], Y - p[1]))) });
  };
  Z.winkel = function (k) {   // rechter Winkel: Bogen mit Punkt
    if (k.grad && Math.abs(k.grad - 90) > .01) {
      const P = [], m = this.G(k.ort), r = k.grad < 25 ? 46 : 34, c = this.ton(k.ton), w0 = k.ab * Math.PI / 180, g = k.grad * Math.PI / 180, L = []; const B = Array.from({ length: 33 }, (_, i) => [m[0] + Math.cos(w0 + i / 32 * g) * r, m[1] - Math.sin(w0 + i / 32 * g) * r]);
      zug(P, B, c, 2); L.push(this.setze(P, { zug: .3, dauer: .7 }).liste); if (k.text) this.schilder.push({ text: k.text, c, L, bogen: [m, w0 + g / 2, r] });
      this.antippbar({ name: 'Winkel', wert: k.text || `${String(k.grad).replace('.', ',')}°`, info: k.info, teile: () => L, d: (X, Y) => Math.hypot(X - m[0] - Math.cos(w0 + g / 2) * r * .7, Y - m[1] + Math.sin(w0 + g / 2) * r * .7) }); return;
    }
    const P = [], m = this.G(k.ort), r = k.radius || 24, c = this.ton(k.ton), w0 = k.ab * Math.PI / 180, wm = w0 + Math.PI / 4;
    zug(P, Array.from({ length: 25 }, (_, i) => [m[0] + Math.cos(w0 + i / 24 * Math.PI / 2) * r, m[1] - Math.sin(w0 + i / 24 * Math.PI / 2) * r]), c, 1.8); scheibe(P, m[0] + Math.cos(wm) * r * .52, m[1] - Math.sin(wm) * r * .52, c, 4.4);
    const { liste } = this.setze(P, { zug: .3, dauer: .7 });
    this.antippbar({ name: 'Winkel', wert: '90°', info: 'Ein rechter Winkel. Deshalb gilt hier der Satz des Pythagoras.', teile: () => [liste], d: (X, Y) => Math.hypot(X - m[0] - Math.cos(wm) * r * .5, Y - m[1] + Math.sin(wm) * r * .5) * 1.2 });
  };
  Z.formel = function (k) {   // einzelne Formelzeile im Bauplan: { satz, name, klar, info, gross }
    this.fertig();
    const G = [], y0 = this.fy, fh = this.fh * (k.gross ? 1.4 : 1); this.fy += fh; let px = k.gross ? 38 : 29, q = this.satz(k.satz, px);
    while (px > 13 && (q.b > this.r - this.l || q.auf + q.ab > fh - (k.gross ? 16 : 8))) q = this.satz(k.satz, px -= 1);
    const x = (this.l + this.r - q.b) / 2, y = y0 + (fh - q.auf - q.ab) / 2 + q.auf; q.mal(G, x, y); G.forEach((g) => { g.seite = 'r'; });
    this.zeichenSetzen(G, this.formelAlt ? herkunft(G, this.formelAlt) : null); this.formelAlt = G; const L = G.map((g) => g.liste);
    if (k.gross) { const P = []; for (const d of [5, 9.5]) zug(P, [[x - 6, y + q.ab + d], [x + q.b + 6, y + q.ab + d]], this.ton(k.ton || 0), 2); L.push(this.setze(P, { zug: .5, dauer: .5, warten: .6 }).liste); }
    this.antippbar({ name: k.name, wert: k.klar, info: k.info, teile: () => L, d: (X, Y) => (Y > y0 && Y < y0 + fh ? 8 : 999) });
  };

  // ---------- Funktionsgraph ----------
  const runder = (s) => { const p = Math.pow(10, Math.floor(Math.log10(s))), q = s / p; return (q <= 1.001 ? 1 : q <= 2.001 ? 2 : q <= 5.001 ? 5 : 10) * p; };
  // kopf: { art:'funktion', titel oder kopfzeile, x:[von,bis], y:[von,bis], f, g?, pole?, punkte?, marken?, zeilen? }
  Z.funktionAnfang = function () {
    const k = this.k; this.stapel = this.titelG = this.formelAlt = this.umgefaerbt = null; this.mitglieder = {}; if (k.kopfzeile) this.titelZeigen(k.kopfzeile);
    const H = this.u - this.o, text = 15, tinte = this.farbeOder(null), leise = hex(this.w.leise); let gu = this.u;
    if (k.zeilen) {
      const min = Math.max(118, H * .4); this.stapelAnfang(k.zeilen, this.o + min + 10, this.u); const s = this.stapel;
      if (!s.rollt) this.stapelAnfang(k.zeilen, this.o + Math.max(min, Math.min(H * .62, H - s.m.reduce((a, q) => a + q.auf + q.ab, 0) - s.px * .75 * s.m.length - 10)) + 10, this.u, s.px, s.px);
      gu = this.stapel.oben - 10;
    }
    this.go = this.o + 13; this.gu = gu - 21;
    const [y0, y1] = k.y, [x0, x1] = k.x; let sy = runder((y1 - y0) / Math.max(2, Math.floor((this.gu - this.go) / 30))); if (Math.floor(y1 / sy + 1e-9) - Math.ceil(y0 / sy - 1e-9) < 1) sy = runder(sy * .45); const Ys = [], Xs = k.marken ? k.marken.filter(([v]) => v >= x0 - 1e-9 && v <= x1 + 1e-9) : [];
    for (let i = Math.ceil(y0 / sy - 1e-9); i * sy <= y1 + 1e-9; i++) Ys.push([i * sy, zahl(i * sy)]);
    this.gl = this.l + Math.max(...Ys.map((q) => this.breite(q[1], text, 400))) + 9; this.gr = this.r - 13; const b = this.gr - this.gl;
    this.X = (v) => this.gl + (v - x0) / (x1 - x0) * b; this.Y = (v) => this.gu - (v - y0) / (y1 - y0) * (this.gu - this.go);
    if (!k.marken) { const sx = runder((x1 - x0) / Math.max(3, Math.floor(b / 38))); for (let i = Math.ceil(x0 / sx - 1e-9); i * sx <= x1 + 1e-9; i++) Xs.push([i * sx, zahl(i * sx)]); }
    // Karopapier, Achsen mit Pfeilen. Die Zahlen stehen außerhalb am Rand, darum kann nie eine Kurve darüberlaufen
    const K = [], A = [], T = [], ax = this.X(0), ay = this.Y(0), karo = misch(this.papier(), hex(this.w.tinte), .2);
    for (const [v] of Xs) this.punktlinie(K, this.X(v), this.go, this.X(v), this.gu, karo, 1, 2, 1.25); for (const [v] of Ys) this.punktlinie(K, this.gl, this.Y(v), this.gr, this.Y(v), karo, 1, 2, 1.25);
    const pfeil = (x, y, dx, dy) => zug(A, [[x - dx * 7 - dy * 4, y - dy * 7 - dx * 4], [x, y], [x - dx * 7 + dy * 4, y - dy * 7 + dx * 4]], tinte, 1.7);
    zug(A, [[this.gl, ay], [this.gr + 4, ay]], tinte, 1.7); pfeil(this.gr + 4, ay, 1, 0); zug(A, [[ax, this.gu], [ax, this.go - 4]], tinte, 1.7); pfeil(ax, this.go - 4, 0, -1);
    let rand = -1e9; for (const [v, t] of Xs) { const w = this.breite(t, text, 400), x = Math.min(this.r - w / 2, this.X(v)); if (x - w / 2 < rand + 6) continue; rand = x + w / 2; this.wort(T, t, x, this.gu + 17, { px: text, farbe: leise, aus: 'mitte' }); }
    for (const [v, t] of Ys) this.wort(T, t, this.gl - 7, this.Y(v) + 5, { px: text, farbe: leise, aus: 'rechts' });
    const eng = ax > this.gr - 20; this.wort(T, 'x', this.r, ay + (ay + 18 > this.gu + 4 ? -7 : 17), { px: 16, schief: true, aus: 'rechts' }); this.wort(T, 'y', ax + (eng ? -9 : 9), this.go - 1, { px: 16, schief: true, aus: eng ? 'rechts' : 'links' });
    this.setze(K, { ebene: 0, zug: .5, dauer: .8 }); this.setze(A, { ebene: 1, zug: .4, dauer: .8 }); this.setze(T, { ebene: 3, zug: .4, dauer: .8 });
    this.bahnen = [k.f, k.g].filter(Boolean).map((f) => this.bahn(f, k.pole || [])); this.leer = []; this.platzieren(k.punkte || []);
  };
  // Kurve als Streckenzüge: an Polstellen und Sprüngen getrennt, am Rand sauber abgeschnitten
  Z.bahn = function (f, pole) {
    const [x0, x1] = this.k.x, [u, o] = this.k.y, n = 1400, Zuege = [], q = (x, y) => [this.X(x), this.Y(y)]; let L = null; const ende = () => { if (L && L.length > 1) Zuege.push(L); L = null; };
    let a = x0, p = f(a);
    for (let i = 1; i <= n; i++) {
      const b = x0 + (x1 - x0) * i / n, r = f(b); let A = a, P = p, B = b, R = r; a = b; p = r;
      if ((!isFinite(P) && !isFinite(R)) || pole.some((v) => v >= A && v <= B)) { ende(); continue; }
      if (isFinite(P) !== isFinite(R)) {   // Rand des Bereichs, in dem es Werte gibt
        const l = isFinite(P); let c = A, d = B; for (let j = 0; j < 50; j++) { const m = (c + d) / 2; if (isFinite(f(m)) === l) c = m; else d = m; }
        if (l) { B = c; R = f(c); } else { A = d; P = f(d); } if (A >= B) { ende(); continue; }
      }
      if (Math.abs(R - P) > (o - u) * .25) { let c = A, d = B; for (let j = 0; j < 40; j++) { const m = (c + d) / 2, v = f(m); if (Math.abs(v - f(c)) > Math.abs(f(d) - v)) d = m; else c = m; } if (!(Math.abs(f(d) - f(c)) < Math.abs(R - P) * .3)) { ende(); continue; } }
      if ((P < u && R < u) || (P > o && R > o)) { ende(); continue; }
      const s = (g) => A + (B - A) * (g - P) / (R - P); let c = [A, P], d = [B, R]; if (P < u) c = [s(u), u]; if (P > o) c = [s(o), o]; if (R < u) d = [s(u), u]; if (R > o) d = [s(o), o];
      if (P < u || P > o) ende(); if (!L) L = [q(...c)]; L.push(q(...d)); if (R < u || R > o) ende();
    }
    ende(); return Zuege;
  };
  // Freie Plätze für die Beschriftung der Punkte suchen: nie auf Kurven, Punkten oder anderen Texten
  Z.platzieren = function (Q) {
    const H = [], px = 17, ax = this.X(0), ay = this.Y(0); for (const b of this.bahnen) for (const l of b) { let z = null; for (const p of l) if (!z || Math.hypot(p[0] - z[0], p[1] - z[1]) > 3) H.push(z = p); }
    for (const q of Q) { q.X = this.X(q.x); q.Y = this.Y(q.y); }
    for (const q of Q) {
      if (!q.text) continue; const b = this.satz(q.text, px).b + 4, h = 20; let best = null;
      for (const r of [0, 8, 18, 30, 44, 60]) for (let w = 0; w < 16; w++) {
        const c = Math.cos(w * TAU / 16 - .6), s = Math.sin(w * TAU / 16 - .6), mx = q.X + c * (b / 2 + 11 + r), my = q.Y + s * (h / 2 + 11 + r), k = [mx - b / 2, my - h / 2, mx + b / 2, my + h / 2], drin = (p, d) => p[0] > k[0] - d && p[0] < k[2] + d && p[1] > k[1] - d && p[1] < k[3] + d;
        if (k[0] < this.gl + 2 || k[2] > this.gr || k[1] < this.go || k[3] > this.gu - 1) continue;
        if (this.leer.some((e) => k[0] < e[2] + 5 && k[2] > e[0] - 5 && k[1] < e[3] + 2 && k[3] > e[1] - 2) || H.some((p) => drin(p, 5)) || Q.some((p) => drin([p.X, p.Y], 9))) continue;
        // auch Achsen und gestrichelte Linien bleiben frei; findet sich kein Platz, steht der Wert nur in der Formel und beim Antippen
        if ((k[0] - 3 < ax && k[2] + 3 > ax) || (k[1] - 1 < ay && k[3] + 1 > ay) || Q.some((e) => e.lot && e.X > k[0] - 4 && e.X < k[2] + 4 && Math.min(e.Y, ay) < k[3] && Math.max(e.Y, ay) > k[1]) || (this.k.pole || []).some((p) => this.X(p) > k[0] - 4 && this.X(p) < k[2] + 4)) continue;
        if (!best || r < best.r) best = { r, k };
      }
      if (best) { q.platz = best.k; this.leer.push(best.k); }
    }
  };
  // Druckraster zwischen zwei Kurven: je weiter sie auseinander sind, desto dicker die Punkte. Wo beide gleich sind, ist es leer
  Z.abstandsraster = function () {
    const k = this.k, g = k.g || (() => 0), P = [], r = 5.2, hell = this.papier(), oben = misch(hell, this.ton(0), .4), unten = misch(hell, this.ton(k.g ? 2 : 1), .4), h = this.gu - this.go;
    for (let j = 0, y = this.go + 3; y < this.gu - 2; j++, y += r * .5) for (let x = this.gl + 3 + (j & 1) * r / 2; x < this.gr - 2; x += r) {
      const w = k.x[0] + (x - this.gl) / (this.gr - this.gl) * (k.x[1] - k.x[0]), a = k.f(w), b = g(w); if (!isFinite(a) || !isFinite(b)) continue;
      const A = this.Y(a), B = this.Y(b); if (y < Math.min(A, B) + 4 || y > Math.max(A, B) - 4 || this.leer.some((q) => x > q[0] - 3 && x < q[2] + 3 && y > q[1] - 3 && y < q[3] + 3)) continue;
      scheibe(P, x, y, a > b ? oben : unten, .9 + 2.5 * Math.sqrt(Math.min(1, Math.abs(A - B) / (h * .75))));
    }
    if (P.length) this.setze(P, { ebene: 0, zug: .9, dauer: .9, reihe: (p, q) => (p[q] - this.gl) / (this.gr - this.gl) });
  };
  Z.kurve = function (k) {
    if (this.art === 'mathe') { this.figurKurve(k); return; }
    const zweite = this.k.g && k.f === this.k.g, P = [], c = this.ton(k.ton || 0), B = zweite ? this.bahnen[1] : k.f === this.k.f ? this.bahnen[0] : this.bahn(k.f, this.k.pole || []), S = B.flat();
    for (const l of B) zug(P, l, c, 3.2);
    const titel = this.titelG ? this.titelG.filter((g) => !this.k.g || g.seite === (zweite ? 'r' : 'l')).flatMap((g) => g.P) : null;
    if (P.length) this.setze(P, { ebene: 1, zug: 1.1, dauer: .9, aus: titel, reihe: (p, q) => (p[q] - this.gl) / (this.gr - this.gl) });   // die Kurve wächst aus ihrer Gleichung heraus
    if (zweite) return; const f = k.f, g = this.k.g;
    this.antippbar({ kurve: true, d: (X, Y) => (Y < this.gu + 10 && Y > this.go - 20 ? 20 + Math.min(24, S.reduce((m, q) => Math.min(m, Math.hypot(q[0] - X, q[1] - Y)), 99)) : 999), werte: (X) => {
      const [x0, x1] = this.k.x, st = runder((x1 - x0) / 120), xr = Math.max(x0, Math.min(x1, x0 + (X - this.gl) / (this.gr - this.gl) * (x1 - x0))), fest = (this.k.punkte || []).find((q) => !q.offen && Math.abs(this.X(q.x) - this.X(xr)) < 5);
      const x = fest ? fest.x : Math.round(xr / st) * st, y = f(x), da = isFinite(y), ort = da && y >= this.k.y[0] && y <= this.k.y[1] ? [this.X(x), this.Y(y)] : null, name = `Bei x ${genau(x) ? '=' : '≈'} ${zahl(x)}`;
      if (!g) return { name, wert: da ? `y ${genau(y) ? '=' : '≈'} ${zahl(y)}` : 'kein Wert', info: da ? 'Zieh den Finger über die Kurve, um andere Werte zu sehen.' : 'Hier lässt sich die Funktion nicht ausrechnen.', ort };
      const z = g(x), d = y - z, eq = Math.abs(d) < 1e-9 * (1 + Math.abs(y)) || (fest && fest.loesung); if (!isFinite(d)) return { name, wert: 'kein Wert', info: 'Hier lässt sich eine Seite nicht ausrechnen.', ort: null };
      return { name, wert: `links ${zahl(y)}, rechts ${zahl(eq ? y : z)}`, info: eq ? 'Beide Seiten sind gleich groß. Das ist eine Lösung.' : `Die linke Seite ist um ${zahl(Math.abs(d))} zu ${d > 0 ? 'groß' : 'klein'}.`, ort };
    } });
  };
  Z.pol = function (x) {   // Stelle ohne Wert, an der die Kurve senkrecht wegläuft
    const P = [], X0 = this.X(x), c = this.ton(1); for (let y = this.go; y < this.gu; y += 9) zug(P, [[X0, y], [X0, Math.min(this.gu, y + 4.5)]], c, 1.8);
    const { liste } = this.setze(P, { ebene: 1, zug: .4, dauer: .8 });
    this.antippbar({ name: 'Kein Wert', wert: `x ${genau(x) ? '=' : '≈'} ${zahl(x)}`, info: 'Hier müsste man durch null teilen. Die Kurve kommt immer näher, berührt die Linie aber nie.', teile: () => [liste], d: (X, Y) => (Y < this.gu ? Math.abs(X - X0) : 999) });
  };
  Z.stelle = function (k) {
    const P = [], x = this.X(k.x), y = this.Y(k.y), c = this.ton(k.ton == null ? 1 : k.ton), L = [];
    if (k.lot) { const ay = this.Y(0), v = Math.sign(ay - y), Q = []; for (let t = 0; t < Math.abs(ay - y) - 1; t += 7) zug(Q, [[x, y + v * t], [x, y + v * Math.min(Math.abs(ay - y), t + 3.6)]], c, 1.8); if (Q.length) L.push(this.setze(Q, { ebene: 1, zug: .5, dauer: .7, warten: .3 }).liste); }
    scheibe(P, x, y, this.papier(), 19); for (let i = 0; i < 170; i++) { const w = i * 2.39996, r = Math.sqrt(i / 170) * 6; if (!k.offen || r > 3.6) scheibe(P, x + Math.cos(w) * r, y + Math.sin(w) * r, c, 1.8); }
    L.push(this.setze(P, { ebene: 2, zug: .1, dauer: .8, aus: k.aus }).liste);
    if (k.platz) { const G = []; this.satz(k.text, 17, c).mal(G, k.platz[0] + 2, k.platz[3] - 4.5); L.push(this.setze(G.flatMap((g) => g.P), { ebene: 3, zug: .1, dauer: .9, aus: k.aus, warten: .1 }).liste); }
    this.antippbar({ name: k.name, wert: k.klar || `x ${genau(k.x) ? '=' : '≈'} ${zahl(k.x)}, y ${genau(k.y) ? '=' : '≈'} ${zahl(k.y)}`, info: k.info, teile: () => L, d: (X, Y) => Math.hypot(X - x, Y - y) * .6 });
  };

  // ---------- Fertiger Bauplan: Gleichung ----------
  const und = (A) => (A.length < 2 ? A.join('') : A.slice(0, -1).join(A.some((t) => t.includes(',')) ? '; ' : ', ') + ' und ' + A[A.length - 1]), zei = (v) => (genau(v) ? '=' : '≈');
  const hatFn = (a, n) => hat(a, (q) => q.a === 'fn' && n.includes(q.n)), zusatz = (A) => (A.some((a) => hatFn(a, ['sin', 'cos', 'tan'])) ? ' Winkel sind hier im Bogenmaß gemeint: 180° sind π, also rund 3,14.' : '') + (A.some((a) => hatFn(a, ['log'])) ? ' log ist hier der Zehnerlogarithmus.' : '');
  function xWert(q) {   // Lösung -> { z: = oder ≈, k: Formel, t: Text, n: Näherung dahinter }
    if (q.b) { const d = dezimal(q.b); return { z: '=', k: bk(q.b), t: bt(q.b), n: betragText(q.b) !== null ? null : d !== null && genau(d) ? ['=', zahl(d)] : ['≈', zahl(q.x)] }; }
    return { z: glatt(q.x) === q.x && genau(q.x) ? '=' : '≈', k: zahl(q.x), t: zahl(q.x), n: null };
  }
  function gleichungsPlan(eingabe, L, R) {
    mitKomma = [L, R].some((a) => hat(a, (q) => q.a === 'zahl' && q.dez)) && ![L, R].some((a) => hat(a, (q) => q.a === '/'));
    const E = loesen(L, R), { X, art, zeilen: Z } = E, f = rechner(L), g = rechner(R); if (art === 'leer') return null;
    const xs = X.map((q) => q.x), W = X.map(xWert), titel = Z[0].klar, rund = (w) => w.z === '≈' || (w.n && w.n[0] === '≈');
    // Ergebniszeile
    let text, knoten; const raus = E.raus.length ? ` ${und(E.raus.map((q) => `x ${zei(q.x)} ${zahl(q.x)}`))} fällt weg, weil dort ein Nenner null wird.` : '';
    if (art === 'nie') text = 'keine Lösung'; else if (art === 'immer') text = E.gesucht ? 'überall gleich' : E.ausnahmen.length ? `jede Zahl außer ${und(E.ausnahmen)}` : 'jede Zahl passt'; else if (art === 'teils') text = 'nicht eindeutig'; else if (art === 'unklar') text = 'keine gefunden'; else if (X.length > 4) text = `${X.length} Lösungen`;
    else { const eine = X.length === 1; knoten = W.flatMap((w, i) => [...(i ? [','] : []), eine ? 'x' : { tief: ['x', String(i + 1)] }, w.z, w.k, ...(w.n && eine ? w.n : [])]); text = W.map((w, i) => `x${eine ? '' : '₀₁₂₃₄'[i + 1]} ${w.z} ${w.t}${w.n && eine ? ` ${w.n[0]} ${w.n[1]}` : ''}`).join(', '); }
    const y1 = X.length === 1 ? f(xs[0]) : NaN, probe = isFinite(y1) ? `Probe: Setzt man x ein, kommt auf beiden Seiten ${genau(y1) ? '' : 'rund '}${zahl(y1)} heraus.` : '';
    const info = E.gesucht ? { unklar: 'Das heißt nicht sicher, dass es keine gibt.', teils: 'Die Kurven liegen stellenweise so dicht zusammen, dass ich keine genaue Lösung nennen kann.', immer: 'Beide Seiten stimmen an allen geprüften Stellen überein.' }[art] || `Am Graphen gesucht, nicht umgeformt. ${probe}` : art === 'nie' ? raus.trim() || 'Kein x macht beide Seiten gleich groß.' : art === 'immer' ? 'Beide Seiten sind immer gleich groß.' : (probe || 'Jede dieser Zahlen macht beide Seiten gleich groß.') + raus;
    const ende = { ganz: { in: knoten || text, ton: 1 }, ergebnis: true, name: 'Ergebnis', klar: text, info, kleiner: X.length > 2 ? 1 : X.length === 2 ? 1.12 : 1.22 }, zeilen = [...Z, ende];
    // Ausschnitt: alle Lösungen, der Ursprung und die Scheitelpunkte sollen zu sehen sein
    const ex = [L, R].map(exakt).filter(Boolean), merk = ex.flatMap((e) => (grad(e.D) === 0 && grad(e.N) > 1 ? nullstellenP(pabl(e.N)).map((q) => q.x) : [])), pole = ex.flatMap((e) => nullstellenP(e.D).map((q) => q.x));
    const viele = X.length > 8, zeig = E.trig ? [-9.5, 9.5] : X.length && !viele ? xs : merk.length ? merk : pole; let lo = Math.min(0, ...zeig), hi = Math.max(0, ...zeig); const sp = hi - lo, pad = E.trig ? .5 : sp > 0 ? Math.max(sp * .4, sp < 1 ? sp * 1.5 : 1.2) : 4; lo -= pad; hi += pad;
    const V = [0], proben = []; for (let i = 0; i <= 200; i++) for (const q of [f, g]) { const v = q(lo + (hi - lo) * i / 200); if (isFinite(v)) proben.push(v); } if (!proben.length) return null; proben.sort((a, b) => a - b); const anteil = (p) => proben[Math.floor((proben.length - 1) * p)];
    for (const x of xs) if (x >= lo && x <= hi && isFinite(f(x))) V.push(f(x)); if (!X.length) V.push(anteil(.2), anteil(.8));
    const bezug = 6 * Math.max(...V.map(Math.abs)), dazu = (v) => { if (isFinite(v) && (Math.abs(v) <= bezug || bezug < 1e-8)) V.push(v); }; dazu(f(0)); dazu(g(0)); for (const x of merk) if (x >= lo && x <= hi) { dazu(f(x)); dazu(g(x)); }
    let yl = Math.min(...V), yh = Math.max(...V); if (yh - yl < 1e-6) { const r = Math.max(Math.abs(anteil(.1)), Math.abs(anteil(.9))) || 1; yl -= r; yh += r; } const ys = yh - yl; yh += ys * (yh > 0 ? .24 : .13); yl -= ys * (yl < 0 ? .24 : .13);
    const punkte = X.map((q, i) => ({ x: q.x, y: f(q.x), loesung: true, lot: !viele, text: X.length < 5 ? `x ${rund(W[i]) ? '≈' : '='} ${zahl(q.x)}` : '', name: 'Lösung', klar: `x ${W[i].z} ${W[i].t}${W[i].n ? ` ${W[i].n.join(' ')}` : ''}`, info: 'Hier treffen sich die Kurven. Beide Seiten sind gleich groß.' })).filter((q) => q.x >= lo && q.x <= hi);
    const plan = [[900, { kopf: { art: 'funktion', titel: '', kopfzeile: [{ in: satzbaum(L), ton: 0 }, '=', { in: satzbaum(R), ton: 2 }], x: [lo, hi], y: [yl, yh], f, g, pole, punkte, zeilen } }], [500, { kurve: { f, ton: 0 } }], [900, { kurve: { f: g, ton: 2 } }], [700, { mal: (z) => z.abstandsraster() }], [100, { satz: 'Blau ist die linke Seite der Gleichung, Grün die rechte.' }]];
    zeilen.forEach((z, i) => { plan.push([z.vorher ? 1500 : 1150, { mal: (q) => q.zeileZeigen(i) }]); if (z.vorher) plan.push([1500, { mal: (q) => q.zeileEinsetzen(i) }]); if (z.op) plan.push([650, { mal: (q) => q.opZeigen(i) }]); });
    for (const p of punkte) plan.push([punkte.length > 4 ? 120 : 350, { mal: (z) => z.stelle({ ...p, platz: p.platz, aus: ende.G.flatMap((e) => e.P) }) }]);   // das Ergebnis fliegt auf den Schnittpunkt
    const bereich = `Zwischen −${E.bereich} und ${E.bereich}`, liste = X.length && X.length < 5 ? `x ${W.some(rund) ? '≈' : '='} ${und(X.map((q) => zahl(q.x)))}` : '';
    plan.push([200, { satz: art === 'nie' ? (raus ? `Es gibt keine Lösung.${raus}` : 'Sie treffen sich nie, es gibt keine Lösung.') : art === 'immer' ? (E.gesucht ? 'Beide stimmen an allen geprüften Stellen überein.' : E.ausnahmen.length ? `Beide sind immer gleich, nur bei x = ${und(E.ausnahmen)} gibt es keinen Wert.` : 'Beide liegen genau aufeinander, jede Zahl ist eine Lösung.') : art === 'unklar' ? `${bereich} habe ich keine Lösung gefunden.` : art === 'teils' ? 'Stellenweise liegen sie so dicht zusammen, dass ich keine genaue Lösung nennen kann.' : E.gesucht ? (X.length > 4 ? `${bereich} habe ich ${X.length} Lösungen gefunden.` : `${bereich} treffen sie sich bei ${liste}.`) : X.length > 4 ? `Es gibt ${X.length} Lösungen.` : `Bei ${liste} sind beide gleich groß.${raus}` }]);
    const tab = zeilen.map((z) => [z.name, z.klar + (z.opText ? `  | ${z.opText}` : '')]); if (X.length > 4) X.forEach((q, i) => tab.push([`Lösung ${i + 1}`, `x ${W[i].z} ${W[i].t}`]));
    return { id: 'f:' + eingabe.trim(), welt: 'mathe', frage: eingabe.trim(), worte: [], plan, rechnung: true, hinweis: 'Zieh über den Graphen', ergebnis: { art, X, text, titel, gesucht: !!E.gesucht, zeilen: zeilen.map((z) => z.klar), ops: zeilen.map((z) => z.opText || ''), saetze: plan.map((q) => q[1].satz).filter(Boolean) }, mehr: { text: `Dein Handy hat das selbst ausgerechnet. Das Zeichen ≈ heißt: gerundet.${E.gesucht ? ' Diese Gleichung habe ich nicht umgeformt, sondern die Schnittpunkte der Kurven gesucht.' : ''}${zusatz([L, R])}`, kopf: 'Rechenweg', werte: tab } };
  }

  // ---------- Fertiger Bauplan: Funktion ----------
  function funktionsPlan(eingabe, A, name) {
    const U = untersuchen(A), { f, N, E, Q, Luecken } = U; if (U.leer) return null;
    const feat = [...N, ...E.map((e) => e[0]), ...Q, ...Luecken.map((q) => q[0])], M = Math.max(0, ...feat.map(Math.abs)); let lo, hi;
    if (U.voll) { const R = M < 1e-9 ? 5 : M <= 1.2 ? M * 3 : Math.max(5, M * 1.35); lo = -R; hi = R; if (M > 5 && Math.min(...feat) >= 0) lo = -M * .25; if (M > 5 && Math.max(...feat) <= 0) hi = M * .25; }
    else { lo = -U.R * 1.04; hi = U.R * 1.04; if (U.ab && !U.k) lo = Math.max(lo, Math.min(0, U.ab[0]) - 1); if (U.bis && !U.k) hi = Math.min(hi, Math.max(0, U.bis[0]) + 1); }
    const W = []; for (let i = 0; i <= 400; i++) { const v = f(lo + (hi - lo) * i / 400); if (isFinite(v)) W.push(v); } if (W.length < 8) return null; W.sort((a, b) => a - b);
    const y0 = f(0), B = W.map(Math.abs).sort((a, b) => a - b), med = B[Math.floor(B.length / 2)], gross = B[B.length - 1], wichtig = [...E.map((e) => e[1]), ...Luecken.map((q) => q[1]), ...(isFinite(y0) ? [y0] : [])].map(Math.abs).filter((v) => v < Math.max(40 * med, 100));
    const lim = Math.max(4 * med, Math.min(8, gross), 1.4 * Math.max(0, ...wichtig)); let yl = Math.max(-lim, Math.min(0, W[0])), yh = Math.min(lim, Math.max(0, W[W.length - 1])); if (yh - yl < 1e-9) { yl = -1; yh = 1; } const sp = yh - yl; yl -= sp * .1; yh += sp * .1;
    const wenig = N.length < 5 && N.length + E.length <= 6, P = N.map((x) => ({ x, y: 0, text: wenig ? `x ${zei(x)} ${zahl(x)}` : '', name: 'Nullstelle', klar: `x ${zei(x)} ${zahl(x)}`, info: 'Hier trifft die Kurve die x-Achse, y ist also null.' }));
    for (const [x, y, v] of E) {
      const art = v > 0 ? 'Hochpunkt' : 'Tiefpunkt', n = P.find((p) => Math.abs(p.x - x) < 1e-6); if (n) { n.info = `Hier berührt die Kurve die x-Achse. Das ist zugleich ein ${art}.`; continue; }
      if (y >= yl && y <= yh) P.push({ x, y, ton: 2, text: wenig ? `(${zahl(x)} | ${zahl(y)})` : '', name: art, info: v > 0 ? 'Höher kommt die Kurve in der Nähe nicht.' : 'Tiefer kommt die Kurve in der Nähe nicht.' });
    }
    for (const [x, y] of Luecken) if (y >= yl && y <= yh) P.push({ x, y, offen: true, text: wenig ? 'Lücke' : '', name: 'Lücke', klar: `x ${zei(x)} ${zahl(x)}`, info: 'Für dieses x gibt es keinen Wert, weil man durch null teilen müsste. Die Kurve hat hier ein Loch.' });
    if (isFinite(y0) && Math.abs(y0) > 1e-9 && y0 >= yl && y0 <= yh && !P.some((p) => Math.abs(p.x) < 1e-6)) P.push({ x: 0, y: y0, ton: 3, text: wenig ? `(0 | ${zahl(y0)})` : '', name: 'Schnitt mit der y-Achse', info: 'Diesen Wert bekommst du, wenn du für x null einsetzt.' });
    let marken = null; const takt = U.trig && [1, 2, 3, 4, 6, .5, .25].find((v) => Math.abs(U.k - v) < 1e-4);
    if (takt) marken = Array.from({ length: 9 }, (_, j) => { const i = j - 4, t = Number(ggt(BigInt(i * 4), BigInt(takt * 8))) || 1, a = i * 4 / t, b = takt * 8 / t; return [i * Math.PI / 2 / takt, i ? `${a < 0 ? '−' : ''}${Math.abs(a) === 1 ? '' : Math.abs(a)}π${b === 1 ? '' : '/' + b}` : '0']; });
    const plan = [[900, { kopf: { art: 'funktion', titel: '', kopfzeile: { in: name === 'y' ? ['y', '=', satzbaum(A)] : [name, { klammer: 'x' }, '=', satzbaum(A)], ton: 0 }, x: [lo, hi], y: [yl, yh], f, pole: Q, punkte: P, marken } }], [1300, { kurve: { f, ton: 0 } }], [700, { mal: (z) => z.abstandsraster() }]];
    for (const x of Q.slice(0, 12)) plan.push([150, { mal: (z) => z.pol(x) }]); for (const p of P.slice(0, 24)) plan.push([300, { mal: (z) => z.stelle(p) }]);
    const xl = (L) => `x ${L.every(genau) ? '=' : '≈'} ${und(L.map(zahl))}`, T = [], trifft = U.voll ? 'Die Kurve trifft' : 'Im gezeigten Bereich trifft die Kurve', beruehrt = N.length === 1 && E.some((e) => Math.abs(e[0] - N[0]) < 1e-6);
    T.push(U.null0 ? (U.voll ? 'Die Kurve liegt genau auf der x-Achse.' : 'Im gezeigten Bereich liegt die Kurve auf der x-Achse.') : U.teils ? 'Die Kurve liegt stellenweise auf der x-Achse oder sehr dicht daran.' : N.length > 4 ? `${trifft} die x-Achse ${N.length}-mal.` : N.length ? `${beruehrt ? trifft.replace('trifft', 'berührt') : trifft} die x-Achse bei ${xl(N)}.` : `${trifft} die x-Achse nicht.`);
    if (Q.length === 1) T.push(`Bei x ${zei(Q[0])} ${zahl(Q[0])} gibt es keinen Wert, dort läuft sie senkrecht weg.`); else if (Q.length) T.push('An den gestrichelten Linien gibt es keinen Wert.');
    else if (U.ab && U.ab[0] > lo) T.push(U.ab[1] ? `Links von x ${zei(U.ab[0])} ${zahl(U.ab[0])} gibt es keinen Wert.` : `Nur rechts von x ${zei(U.ab[0])} ${zahl(U.ab[0])} gibt es Werte.`); else if (U.bis && U.bis[0] < hi) T.push(U.bis[1] ? `Rechts von x ${zei(U.bis[0])} ${zahl(U.bis[0])} gibt es keinen Wert.` : `Nur links von x ${zei(U.bis[0])} ${zahl(U.bis[0])} gibt es Werte.`);
    else if (E.length === 1 && !beruehrt) T.push(`Ihr ${U.voll && U.grad === 2 ? (E[0][2] > 0 ? 'höchster Punkt' : 'tiefster Punkt') : E[0][2] > 0 ? 'Hochpunkt' : 'Tiefpunkt'} liegt bei x ${zei(E[0][0])} ${zahl(E[0][0])} und y ${zei(E[0][1])} ${zahl(E[0][1])}.`); else if (isFinite(y0) && Math.abs(y0) > 1e-9) T.push(`Die y-Achse trifft sie bei y ${zei(y0)} ${zahl(y0)}.`);
    for (const t of T) plan.push([200, { satz: t }]); const st = runder((hi - lo) / 9), werte = []; for (let i = Math.ceil(lo / st); i * st <= hi; i++) { const x = +(i * st).toPrecision(12), y = f(x); werte.push([`x = ${zahl(x)}`, isFinite(y) ? (genau(y) ? '' : '≈ ') + zahl(y) : 'kein Wert']); }
    return { id: 'f:' + eingabe.trim(), welt: 'mathe', frage: eingabe.trim(), worte: [], plan, rechnung: true, hinweis: 'Zieh über den Graphen', untersucht: { ...U, titel: `${name === 'y' ? 'y' : name + '(x)'} = ${klartext(A)}`, saetze: T, x: [lo, hi], y: [yl, yh] }, mehr: { text: `Dein Handy hat die Kurve selbst ausgerechnet. Das Zeichen ≈ heißt: gerundet.${U.voll ? '' : ' Punkte außerhalb des gezeigten Bereichs habe ich nicht gesucht.'}${zusatz([A])}`, kopf: 'Wertetabelle', werte } };
  }

  // „x = 5“ und „x-Achse“ sollen im Text nie am Zeilenende auseinanderfallen
  const klammern = (p) => { if (p) for (const q of p.plan) if (q[1].satz) q[1].satz = q[1].satz.replace(/ ([=≈]) /g, '\u00a0$1\u00a0').replace(/([xy])-Achse/g, '$1\u2060-\u2060Achse'); return p; };
  // Findet den Rechenausdruck auch mitten im Satz: „Was ist 3x + 5 = 20, löse nach x“. Im Zweifel null
  window.rechenPlan = (text) => {
    text = String(text || ''); const q = erkennen(text); if (!q) return null;
    try { if (q.art === 'funktion') { mitKomma = false; return klammern(funktionsPlan(text, q.A, q.name)); } return klammern(gleichungsPlan(text, q.L, q.R)); } catch (e) { if (window.MATHE.laut) throw e; return null; }
  };
  window.MATHE = { erkennen, loesen, untersuchen, rechner, klartext, zahl, scheibe, zug, misch, hex, laut: false };
})();
