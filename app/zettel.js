/* Zettel: ein Blatt Karopapier, auf dem ein Stift den Rechenweg Schritt für Schritt schreibt und jeden Schritt erklärt.
   kopf: { art:'zettel', titel, raum? }   schritt: { satz | l und r, rand, notiz, name, info, gross, malt:[…] }
   Formeln haben dasselbe Format wie bei „mathe“. Alles Gezeichnete besteht aus Strichen in Schreibrichtung. */
(() => {
  'use strict';
  if (!CanvasRenderingContext2D.prototype.roundRect) CanvasRenderingContext2D.prototype.roundRect = function (x, y, b, h) { this.rect(x, y, b, h); };   // ältere WebViews
  const H = window.Handschrift, FARBE = ['#20369f', '#c8321c', '#0d7a55', '#8a5a00', '#7a34a0', '#1f2a44'], KARO = 18, RAND = 34, klemm = (v, a, b) => Math.max(a, Math.min(b, v));
  let n0 = 1; const zufall = () => { n0 = (n0 * 16807) % 2147483647; return n0 / 2147483647 - .5; };
  const farbe = (t, alt) => (t === undefined || t === null ? alt : typeof t === 'string' && t[0] === '#' ? t : FARBE[((+t || 0) % 6 + 6) % 6]);

  // ---------- Setzen: Kästen aus Strichen. Maß in Zeicheneinheiten, y nach oben, Grundlinie 0 ----------
  const leer = () => ({ b: 0, o: 0, u: 0, S: [] }), schieben = (K, x, y, g = 1) => K.S.map((s) => ({ f: s.f, d: s.d * (g < .8 ? .86 : 1), P: s.P.map((p) => [p[0] * g + x, p[1] * g + y]) }));
  function neben(L) { const R = leer(); for (const K of L) { if (!K.b) continue; if (R.b) R.b += K.ab === undefined ? .7 : K.ab; R.S.push(...schieben(K, R.b, 0)); R.b += K.b; R.o = Math.max(R.o, K.o); R.u = Math.min(R.u, K.u); } return R; }
  // Zeichen, für die es keine Handschrift gibt: aus der Schrift der App in waagerechte Striche zerlegt, damit nie ein leeres Kästchen dasteht
  const druck = {}; function gedruckt(z, f) {
    if (!druck[z]) { const c = document.createElement('canvas'), n = 40; c.width = c.height = n * 2; const g = c.getContext('2d', { willReadFrequently: true }), S = []; let b = 4; try { g.font = `400 ${n}px Overpass, sans-serif`; g.textBaseline = 'alphabetic'; b = Math.max(2, Math.min(n * 1.6, g.measureText(z).width) * 8 / (n * .72)); g.fillText(z, 2, n * 1.4); const D = g.getImageData(0, 0, n * 2, n * 2).data; for (let y = 0; y < n * 2; y += 3) { let an = -1; for (let x = 0; x <= n * 2; x++) { const v = x < n * 2 && D[(y * n * 2 + x) * 4 + 3] > 110; if (v && an < 0) an = x; if (!v && an >= 0) { const k = 8 / (n * .72), Y = (n * 1.4 - y) * k; S.push([[(an - 2) * k, Y], [(x - 2) * k, Y]]); an = -1; } } } } catch (e) { /* ohne Leinwand bleibt die Stelle leer */ } druck[z] = { b: b + .4, S }; }
    const K = druck[z]; return { b: K.b, o: 8, u: 0, S: K.S.map((P) => ({ f, d: .8, P: P.map((p) => p.slice()) })) };
  }
  function wort(t, f) {   // Buchstaben tanzen ein wenig, sonst sieht es gedruckt aus
    const R = leer(); for (const z of t) {
      if (z === ' ' || z === ' ') { R.b += 2.4; continue; } if (z === '⁠') continue; const Q = H.zeichen(z);
      if (!Q && '½⅓¼¾⅔'.includes(z)) { const K = wort(['1/2', '1/3', '1/4', '3/4', '2/3']['½⅓¼¾⅔'.indexOf(z)], f); R.S.push(...schieben(K, R.b, 0)); R.b += K.b; R.o = Math.max(R.o, K.o); continue; }
      if (!Q) { const K = gedruckt(z, f); R.S.push(...schieben(K, R.b, 0)); R.b += K.b; R.o = Math.max(R.o, K.o); continue; }
      const g = 1 + zufall() * .07, dy = zufall() * .34, w = .055 + zufall() * .05; for (const P of Q.S) { R.S.push({ f, d: 1, P: P.map(([x, y]) => [R.b + x * g + y * w, y * g + dy]) }); for (const p of P) { R.o = Math.max(R.o, p[1]); R.u = Math.min(R.u, p[1]); } } R.b += Q.b * g + .25;
    } return R;
  }
  function text(t, f) {   // Formeltext: Rechenzeichen bekommen Luft, hochgestellte Ziffern werden klein gesetzt
    const L = []; t = String(t).replace(/\s+/g, ' '); for (const m of t.match(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+|[₀₁₂₃₄₅₆₇₈₉]+|[-+−=≈≠·×±:÷<>≤≥→⇒]|[^-+−=≈≠·×±:÷<>≤≥→⇒⁰¹²³⁴⁵⁶⁷⁸⁹⁻₀₁₂₃₄₅₆₇₈₉]+/g) || []) {
      const h = /[⁰¹²³⁴⁵⁶⁷⁸⁹⁻]/.test(m), n = /[₀-₉]/.test(m), vor = L[L.length - 1];
      if (h || n) { const K = wort([...m].map((c) => (c === '⁻' ? '−' : String((h ? '⁰¹²³⁴⁵⁶⁷⁸⁹' : '₀₁₂₃₄₅₆₇₈₉').indexOf(c)))).join(''), f); L.push({ b: K.b * .58, o: h ? 9.4 : 2, u: h ? 0 : -2, S: schieben(K, 0, h ? 4.9 : -1.9, .58), ab: .1 }); }
      else if (/^[-+−=≈≠·×±:÷<>≤≥→⇒]$/.test(m)) L.push({ ...wort(m, f), ab: 1.5, op: true });
      else if (m.trim()) { const K = wort(m.trim(), f); K.ab = vor && vor.op ? (L.length === 1 ? .5 : 1.5) : m[0] === ' ' ? 1.6 : .2; L.push(K); }
    }
    const R = neben(L); R.op = L.length === 1 && !!L[0].op; R.endOp = L.length > 0 && !!L[L.length - 1].op; R.vorOp = L.length > 0 && !!L[0].op; return R;
  }
  function setze(k, f) {
    if (k === undefined || k === null) return leer(); if (typeof k === 'string' || typeof k === 'number') return text(k, f);
    if (Array.isArray(k)) { const L = k.map((e) => setze(e, f)).filter((e) => e.b); L.forEach((e, i) => { if (i) e.ab = L[i - 1].endOp || e.vorOp ? (i === 1 && L[0].op ? .5 : 1.5) : .7; }); const R = neben(L); if (L.length) { R.vorOp = L[0].vorOp; R.endOp = L[L.length - 1].endOp; } return R; }
    if (k.in !== undefined) return setze(k.in, farbe(k.ton, f)); if (k.t !== undefined) return setze(k.t, farbe(k.ton, f)); if (k.vz) { const K = setze(k.vz, f); K.op = K.endOp = K.vorOp = false; return K; }
    if (k.hoch) { const a = setze(k.hoch[0], f), b = setze(k.hoch[1], f), y = Math.max(4.6, a.o - 3.2); return { b: a.b + .25 + b.b * .6, o: Math.max(a.o, y + b.o * .6), u: a.u, S: [...a.S, ...schieben(b, a.b + .25, y, .6)] }; }
    if (k.tief) { const a = setze(k.tief[0], f), b = setze(k.tief[1], f); return { b: a.b + .1 + b.b * .55, o: a.o, u: Math.min(a.u, -2.1), S: [...a.S, ...schieben(b, a.b + .1, -2, .55)] }; }
    if (k.bruch) {
      const a = setze(k.bruch[0], f), b = setze(k.bruch[1], f), g = .86, w = Math.max(a.b, b.b) * g + 1.6, ya = 4.9 - a.u * g, yb = 2.3 - b.o * g, P = Array.from({ length: 13 }, (_, i) => [w * i / 12, 3.6 + Math.sin(i * .9) * .05]);
      return { b: w, o: ya + a.o * g, u: yb + b.u * g, S: [...schieben(a, (w - a.b * g) / 2, ya, g), { f, d: 1, P }, ...schieben(b, (w - b.b * g) / 2, yb, g)] };
    }
    if (k.betrag !== undefined) { const a = setze(k.betrag, f), o = Math.max(8, a.o) + .8, u = Math.min(0, a.u) - .8, B = (x) => ({ f, d: 1, P: Array.from({ length: 9 }, (_, i) => [x + Math.sin(i) * .06, o + (u - o) * i / 8]) }); return { b: a.b + 3.4, o, u, S: [B(.7), ...schieben(a, 1.7, 0), B(a.b + 2.7)] }; }
    if (k.wurzel !== undefined && k.grad) { const a = setze({ wurzel: k.wurzel }, f), g = setze(k.grad, f), v = Math.max(0, g.b * .5 - 1.1); return { b: a.b + v, o: Math.max(a.o, 5.2 + g.o * .5), u: a.u, S: [...schieben(g, 0, 5.2, .5), ...schieben(a, v, 0)] }; }   // kleine 3 vor der Wurzel
    if (k.wurzel !== undefined) { const a = setze(k.wurzel, f), o = Math.max(a.o, 7.4) + 1.3, u = Math.min(0, a.u), L = (x0, y0, x1, y1) => Array.from({ length: 9 }, (_, i) => [x0 + (x1 - x0) * i / 8, y0 + (y1 - y0) * i / 8]); return { b: a.b + 5, o: o + .3, u: u - .3, S: [{ f, d: 1, P: [...L(.2, 3.4, 1.1, 4.1), ...L(1.1, 4.1, 2.3, u), ...L(2.3, u, 3.7, o), ...L(3.7, o, a.b + 4.8, o + .15)] }, ...schieben(a, 4.1, 0)] }; }
    if (k.klammer !== undefined) { const a = setze(k.klammer, f), h = Math.max(8, a.o) + 1, u = Math.min(0, a.u) - 1, B = (x, r) => ({ f, d: 1, P: Array.from({ length: 13 }, (_, i) => [x + r * 1.5 * Math.sin(Math.PI * i / 12), h + (u - h) * i / 12]) }); return { b: a.b + 4.6, o: h, u, S: [B(2, -1), ...schieben(a, 2.2, 0), B(a.b + 2.6, 1)] }; }
    return leer();
  }
  // Links und rechts vom ersten Gleichheitszeichen, damit alles sauber untereinandersteht
  function teilen(S) {
    const L = Array.isArray(S) ? S : [S], voll = (e) => typeof e !== 'string' || e.trim();
    for (let i = 0; i < L.length; i++) if (typeof L[i] === 'string') { const m = /^([^=≈<>≤≥≠]*)([=≈<>≤≥≠])([\s\S]*)$/.exec(L[i]); if (m && (m[1].trim() || i)) return { l: [...L.slice(0, i), m[1]].filter(voll), z: m[2], r: [m[3], ...L.slice(i + 1)].filter(voll) }; } return null;
  }
  const laenge = (s) => { let l = 0; for (let i = 1; i < s.P.length; i++) l += Math.hypot(s.P[i][0] - s.P[i - 1][0], s.P[i][1] - s.P[i - 1][1]); return l; };
  const rahmen = (M) => { const X = [], Y = []; for (const e of M) { for (const p of e.linie || []) { X.push(p[0]); Y.push(p[1]); } if (e.punkt) { X.push(e.punkt[0]); Y.push(e.punkt[1]); } if (e.kreis) { const [x, y, r] = e.kreis; X.push(x - r, x + r); Y.push(y - r, y + r); } } if (X.length < 2) return [-5, -5, 5, 5]; const a = Math.min(...X), b = Math.max(...X), c = Math.min(...Y), d = Math.max(...Y), m = Math.max(b - a, d - c, 1e-6) * .12; return [a - m, c - m, b + m, d + m]; };

  // ---------- Ein Blatt ----------
  let Z = null; const $ = (q) => document.querySelector(q);
  class Blatt {
    constructor(k, B, oben, unten) {
      n0 = 4711; this.k = k; this.W = B; this.b = B - 24; this.oben = oben; this.hoch = unten - oben; this.St = []; this.y = 20; this.eq = null; this.dpr = Math.min(2, window.devicePixelRatio || 1); this.groesse(700);
      this.roll = this.rollZiel = 0; this.funken = []; this.stift = [this.b * .8, 60]; this.da = 0; this.n = 0; this.i = -1; this.markA = 0; this.mass = 1; this.ruh = 0; this.ende = this.aus = this.pause = false;
      const T = this.absatz(k.titel || '', FARBE[5], 2.35, this.b - RAND - 20); this.kopfS = T.S; if (T.S.length) this.kopfS.push({ f: FARBE[1], d: .9, P: Array.from({ length: 24 }, (_, i) => [RAND + (T.b + 8) * i / 23, T.u + 4 + Math.sin(i * .5) * .9]) }); this.y = T.u + 20;
    }
    groesse(h) { const alt = this.tinte, c = document.createElement('canvas'); c.width = Math.round(this.b * this.dpr); c.height = Math.round(h * this.dpr); const g = c.getContext('2d', { willReadFrequently: true }); if (alt) g.drawImage(alt, 0, 0); this.tinte = c; this.g = g; this.H = h; }   // im Arbeitsspeicher statt auf der Grafikkarte: Android räumt dort auf, und dann wäre alles bisher Geschriebene weg
    absatz(t, f, g, breit) { const S = []; let cx = 0, y = this.y, bm = 0; for (const w of t.split(/\s+/).filter(Boolean)) { const K = /[⁰¹²³⁴⁵⁶⁷⁸⁹₀-₉]/.test(w) ? text(w, f) : wort(w, f); if (cx && (cx + K.b) * g > breit) { cx = 0; y += 11.4 * g; } for (const s of K.S) S.push({ f, d: 1, P: s.P.map((p) => [RAND + (cx + p[0]) * g, y + (8 - p[1]) * g]) }); cx += K.b + 2.6; bm = Math.max(bm, (cx - 2.6) * g); } return { S, b: bm, u: y + 9.4 * g }; }
    // Setzt einen Schritt auf das Blatt und merkt sich seine Striche
    schritt(q) {
      const S = [], platz = this.b - RAND - 12, y0 = this.y; if (q.notiz) { const N = this.absatz(q.notiz, FARBE[5], 1.85, platz); S.push(...N.S); this.y = N.u + 7; }
      if (q.malt && q.malt.length) this.malen(q, S);
      const ton = q.gross ? FARBE[1] : FARBE[0], T = q.l ? { l: q.l, z: '=', r: q.r } : q.satz ? teilen(q.satz) : null;
      if (T || q.satz) {
        const l = T && setze(T.l, ton), z = T && wort(T.z, ton), r = setze(T ? T.r : q.satz, ton), rand = q.rand ? setze(q.rand, FARBE[1]) : null, rb = rand ? rand.b * .9 + 8 : 0, ges = (T ? l.b + z.b + 3 : 0) + r.b + rb; let g = (q.gross ? 3.05 : 2.75) * (this.k.mass || 1);
        const zwei = !!T && ges * 2 > platz && l.b > 8, voll = zwei ? Math.max(l.b, r.b + z.b + 5 + rb) : ges; g = Math.min(g, platz / voll);
        const oben = Math.max(8, r.o, l && !zwei ? l.o : 0, rand ? rand.o * .9 : 0), unten = Math.min(0, r.u, l && !zwei ? l.u : 0, rand ? rand.u * .9 : 0), hin = (K, x, y, gg = 1) => { for (const s of K.S) S.push({ f: s.f, d: s.d * Math.min(1, g / 2.2), P: s.P.map((p) => [x + p[0] * g * gg, y - p[1] * g * gg]) }); };
        let x = RAND, xa; if (zwei) { const yb = this.y + Math.max(8, l.o) * g; hin(l, RAND, yb); this.y = yb - Math.min(0, l.u) * g + 8; x = RAND + 10; }
        else if (T) { const rechts = (z.b + 3 + r.b + rb) * g; if (this.eq !== null && (RAND + l.b * g > this.eq || this.eq + rechts > this.b - 8)) this.eq = null; if (this.eq === null) this.eq = Math.max(RAND + l.b * g, Math.min(RAND + 62, this.b - 8 - rechts)); x = this.eq - l.b * g; }
        xa = x; const yb = this.y + oben * g; if (T) { if (!zwei) { hin(l, x, yb); x += (l.b + 1.5) * g; } hin(z, x, yb); x += (z.b + 1.5) * g; } hin(r, x, yb); x += r.b * g;
        if (rand) { const xx = x + 3.4 * g; S.push({ f: FARBE[1], d: .8, P: Array.from({ length: 8 }, (_, i) => [xx, yb - 9 * g + 10.4 * g * i / 7]) }); hin(rand, xx + 3 * g, yb, .9); }
        const yu = yb - unten * g; if (q.gross) { for (const d of [6, 10]) S.push({ f: FARBE[1], d: 1, P: Array.from({ length: 20 }, (_, i) => [xa + (x - xa + 4) * i / 19, yu + d + Math.sin(i * .7 + d) * .7]) }); this.y = yu + 26; } else this.y = yu + 16 * (this.k.mass || 1);
      }
      if (this.y + 60 > this.H) this.groesse(Math.max(this.y + 160, this.H * 1.6)); this.St.push({ q, S, y0: y0 - 7, y1: this.y - 7 });
    }
    // Skizze: gleich große Einheiten; nur mit Achsen dürfen sie verschieden sein. Spätere Schritte malen in dieselbe Skizze weiter.
    malen(q, S) {
      if (!this.sk) { const r = this.k.raum || rahmen(q.malt), b = this.b - RAND - 34, dx = r[2] - r[0], dy = r[3] - r[1], frei = q.malt.some((e) => e.kurve || e.achsen); let gx = b / dx, gy = 180 / dy; if (!frei) gx = gy = Math.min(gx, gy); this.sk = { r, gx, gy, x: RAND + 12 + (b - dx * gx) / 2, y: this.y + 14, m: ((P) => (P.length ? [0, 1].map((j) => P.reduce((a, p) => a + p[j], 0) / P.length) : [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2]))(q.malt.flatMap((e) => e.linie || (e.punkt ? [e.punkt] : e.kreis ? [e.kreis] : []))) }; this.y += dy * gy + 52; }
      const K = this.sk, X = (x) => K.x + (x - K.r[0]) * K.gx, Y = (y) => K.y + (K.r[3] - y) * K.gy;
      const strich = (P, f, d = 1) => { const R = []; for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 5)); for (let j = i ? 1 : 0; j <= n; j++) R.push([a[0] + (b[0] - a[0]) * j / n + zufall() * .5, a[1] + (b[1] - a[1]) * j / n + zufall() * .5]); } S.push({ f, d, P: R, sk: true }); };
      // Schilder kommen zum Schluss und suchen sich den Platz, an dem sie am wenigsten verdecken
      const SCH = [], schild = (t, x, y, f, fest) => { if (t) SCH.push([t, x, y, f, fest]); }; if (!K.offen) K.offen = []; if (!K.pkt) { K.pkt = []; K.box = []; }
      const setzen = () => { for (const s of S) if (s.sk) K.pkt.push(...s.P); for (const [t, x, y, f, fest] of SCH) {
        const Q = setze(t, f), g = 2, b = Q.b * g, o = Math.max(5, Q.o) * g, h = o - Q.u * g; let best = null; for (const r of fest ? [0] : [0, 10, 20, 32]) for (let i = 0; i < (r ? 8 : 1); i++) { const cx = klemm(x + Math.cos(i * .785) * r * 1.5, b / 2 + 5, this.b - b / 2 - 6), cy = y + Math.sin(i * .785) * r; let k = r * .55; for (const p of K.pkt) if (Math.abs(p[0] - cx) < b / 2 + 3 && Math.abs(p[1] - cy) < h / 2 + 2) k += 14; for (const q of K.box) if (Math.abs(q[0] - cx) < (q[2] + b) / 2 + 3 && Math.abs(q[1] - cy) < (q[3] + h) / 2 + 2) k += 60; if (!best || k < best[0]) best = [k, cx, cy]; }
        const [, cx, cy] = best; K.box.push([cx, cy, b, h]); const frage = /\?\s*$/.test(String(t)); if (frage) K.offen.push({ cx, cy, b, h, x, y }); else if (!fest && K.offen.length) { const i = K.offen.findIndex((o) => Math.hypot(o.x - x, o.y - y) < 30); if (i >= 0) { const [o] = K.offen.splice(i, 1); S.push({ f: FARBE[1], d: 1, P: Array.from({ length: 9 }, (_, j) => [o.cx - o.b / 2 - 4 + (o.b + 8) * j / 8, o.cy + o.h / 2 - (o.h) * j / 8]) }); } } for (const s of Q.S) S.push({ f: s.f, d: .85, P: s.P.map((p) => [cx - b / 2 + p[0] * g, cy - h / 2 + o - p[1] * g]) }); } };
      const spitze = (a, b, f) => { const w = Math.atan2(b[1] - a[1], b[0] - a[0]), e = (d) => [b[0] - 9 * Math.cos(w + d), b[1] - 9 * Math.sin(w + d)]; strich([e(-.45), b, e(.45)], f); };
      for (const e of q.malt) {
        const f = farbe(e.ton, FARBE[0]);
        if (e.achsen) {
          const y0 = klemm(0, K.r[1], K.r[3]), x0 = klemm(0, K.r[0], K.r[2]), a = [X(K.r[0]), Y(y0)], b = [X(K.r[2]), Y(y0)], c = [X(x0), Y(K.r[1])], d = [X(x0), Y(K.r[3])], s = FARBE[5]; strich([a, b], s, .8); spitze(a, b, s); strich([c, d], s, .8); spitze(c, d, s); schild('x', b[0], b[1] + 13, s); schild('y', d[0] + 13, d[1] + 3, s);
          const weit = K.r[2] - K.r[0], p = 10 ** Math.floor(Math.log10(weit / 4)), sx = [1, 2, 5, 10].map((m) => m * p).find((m) => weit / m <= 7); for (let i = Math.ceil(K.r[0] / sx + .2); i * sx < K.r[2] - sx * .45; i++) if (i) { const v = i * sx; strich([[X(v), Y(y0) - 3], [X(v), Y(y0) + 3]], s, .7); schild(String(+v.toFixed(6)).replace('.', ',').replace('-', '−'), X(v), Y(y0) + 14, s, true); }
        } else if (e.linie) {
          const P = e.linie.map(([x, y]) => [X(x), Y(y)]); strich(P, f); if (e.pfeil) spitze(P[P.length - 2], P[P.length - 1], f);
          if (e.text) { const a = P[0], b = P[1], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; let nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l; if ((mx - X(K.m[0])) * nx + (my - Y(K.m[1])) * ny < 0) { nx = -nx; ny = -ny; } const hb = setze(e.text, f).b; schild(e.text, mx + nx * (9 + hb * Math.abs(nx)), my + ny * 14, f); }
        } else if (e.kreis) { const [x, y, r] = e.kreis; strich(Array.from({ length: 41 }, (_, i) => { const w = -1.4 + i / 40 * 6.4; return [X(x) + Math.cos(w) * r * K.gx, Y(y) + Math.sin(w) * r * K.gy]; }), f); schild(e.text, X(x), Y(y) + r * K.gy + 12, f); }
        else if (e.winkel) {
          const [x, y, ab, gr] = e.winkel, a = (w, R) => [X(x) + Math.cos(w * Math.PI / 180) * R, Y(y) - Math.sin(w * Math.PI / 180) * R]; if (Math.abs(gr - 90) < .01) { const p = a(ab, 13), r = a(ab + 90, 13); strich([p, [p[0] + r[0] - X(x), p[1] + r[1] - Y(y)], r], f, .8); } else strich(Array.from({ length: 13 }, (_, i) => a(ab + gr * i / 12, 24)), f, .8);
          const t = a(ab + gr / 2, 38); schild(e.text, t[0], t[1], f);
        } else if (e.punkt) { const x = X(e.punkt[0]), y = Y(e.punkt[1]); strich([[x - 2.4, y - 2.4], [x + 2.4, y + 2.4], [x + 2.4, y - 2.4], [x - 2.4, y + 2.4]], f, 1.2); if (e.text) { const dx = x - X(K.m[0]), dy = y - Y(K.m[1]), l = Math.hypot(dx, dy); schild(e.text, x + (l > 8 ? dx / l * 15 : 13), y + (l > 8 ? dy / l * 14 : -13), f); } }
        else if (e.kurve) {
          const roh = window.Formel && window.Formel.bauen(String(e.kurve).replace(/^\s*(y|f\(x\))\s*=/i, '').replace(/−/g, '-').replace(/²/g, '^2').replace(/³/g, '^3').replace(/(\d)(?=[a-z(])/gi, '$1*'), ['x']); if (!roh) continue; let T = [], ende = null; const raus = () => { if (T.length > 2) { strich(T, f, 1.1); ende = T[T.length - 1]; } T = []; };
          for (let i = 0; i <= 120; i++) { const x = K.r[0] + (K.r[2] - K.r[0]) * i / 120, y = roh({ x }); if (isFinite(y) && y >= K.r[1] && y <= K.r[3]) T.push([X(x), Y(y)]); else raus(); } raus(); if (ende && e.text) schild(e.text, ende[0] - 16, ende[1] + (ende[1] < Y(K.m[1]) ? 8 : -10), f);
        }
      }
      setzen();
    }
    zug(s, a, b) { const g = this.g, P = s.P; g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); g.strokeStyle = s.f; g.lineCap = g.lineJoin = 'round'; for (let i = Math.max(1, a); i <= b && i < P.length; i++) { const p = P[i - 1], q = P[i]; g.lineWidth = s.d * (1.95 + .4 * Math.sin(i * .37 + p[0] * .21)); g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.stroke(); } }
    papier(g, b, h, roll) { g.fillStyle = '#fbf8ee'; g.fillRect(0, 0, b, h); g.lineWidth = 1; g.strokeStyle = 'rgba(96,140,196,.24)'; g.beginPath(); for (let x = KARO / 2; x < b; x += KARO) { g.moveTo(x, 0); g.lineTo(x, h); } for (let y = KARO / 2 - roll % KARO; y < h; y += KARO) if (y > 0) { g.moveTo(0, y); g.lineTo(b, y); } g.stroke(); g.strokeStyle = 'rgba(214,84,72,.34)'; g.beginPath(); g.moveTo(RAND - 9, 0); g.lineTo(RAND - 9, h); g.stroke(); }
    // Das ganze Blatt fertig beschrieben, für Verlauf, Teilen und Bildprüfung
    ganz() { const k = document.createElement('canvas'), d = 2, h = Math.max(this.b * .9, this.y + 18); k.width = this.b * d; k.height = h * d; const g = k.getContext('2d'); g.scale(d, d); this.papier(g, this.b, h, 0); g.lineCap = g.lineJoin = 'round'; for (const s of [...this.kopfS, ...this.St.flatMap((t) => t.S)]) { g.strokeStyle = s.f; g.lineWidth = 1.95 * s.d; g.beginPath(); s.P.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.stroke(); } return k; }
  }

  // ---------- Ablauf: n Schritte stehen schon da, i ist der gerade erklärte ----------
  const schreiben = (S, nr) => { Z.w = { S, nr, s: 0, p: 1, tempo: klemm(S.reduce((a, s) => a + laenge(s) + 12, 0) / 3.2, 300, 950) }; };
  function geschrieben(nr) { Z.w = null; Z.hebt = 1; Z.ruh = nr < 0 ? .3 : Z.spricht ? 1e9 : Math.max(2.4, 1.2 + (Z.St[nr].q.info || '').length * .058); }
  function fertigZiehen() { const w = Z.w; if (!w) return; for (let i = w.s; i < w.S.length; i++) Z.zug(w.S[i], i === w.s ? w.p : 1, w.S[i].P.length); if (w.S.length) { const P = w.S[w.S.length - 1].P; Z.stift = P[P.length - 1].slice(); } geschrieben(w.nr); }
  function still() { window.Rundgang.stumm(); if (Z) { Z.spricht = false; if (Z.ruh > 100) Z.ruh = .3; } }
  function zeigen(nr, sagen) {
    const z = Z, q = z.St[nr].q; still(); z.i = nr; z.hand = false; if (z.beiSchritt) z.beiSchritt(nr, q);
    if (sagen && z.stimme && z.stimme()) { z.spricht = window.Rundgang.sprich((q.name ? q.name + '. ' : '') + (q.info || ''), () => { if (Z === z) { z.spricht = false; if (z.ruh > 100) z.ruh = .7; } }); z.frist = 5 + (q.info || '').length * .11; }
  }
  function naechster() { if (Z.n >= Z.St.length) return false; const k = Z.n++; Z.aus = false; zeigen(k, true); schreiben(Z.St[k].S, k); return true; }
  function takt(dt) {
    const z = Z; z.da = Math.min(1, z.da + dt / .6); const eilig = z.pause ? 0 : dt; if (z.spricht && (z.frist -= eilig) < 0) { z.spricht = false; if (z.ruh > 100) z.ruh = .5; }
    if (z.w && z.da > .7) {
      const w = z.w; let weg = w.tempo * eilig; while (weg > 0) {
        const s = w.S[w.s]; if (!s) { geschrieben(w.nr); break; }
        if (w.p === 1) { const a = s.P[0], d = Math.hypot(a[0] - z.stift[0], a[1] - z.stift[1]), r = weg * 2.2; z.hebt = Math.min(1, d / 40); if (d > r) { z.stift[0] += (a[0] - z.stift[0]) * r / d; z.stift[1] += (a[1] - z.stift[1]) * r / d; break; } z.stift = a.slice(); weg -= d / 2.2; z.hebt = 0; }
        const a = s.P[w.p - 1], b = s.P[w.p]; if (b) { z.zug(s, w.p, w.p); z.stift = b.slice(); weg -= Math.hypot(b[0] - a[0], b[1] - a[1]) || .01; if (Math.random() < .22) z.funken.push({ x: b[0], y: b[1], vx: (Math.random() - .5) * 46, vy: -14 - Math.random() * 40, t: 0, f: s.f }); } if (++w.p >= s.P.length) { w.s++; w.p = 1; }
      }
    } else if (!z.w && z.i >= 0 && z.St[z.i]) { const a = [z.b * .84, Math.min(z.roll + z.hoch - 14, z.St[z.n - 1].y1 + 74)], e = Math.min(1, dt * 3.2); z.stift[0] += (a[0] - z.stift[0]) * e; z.stift[1] += (a[1] - z.stift[1]) * e; }   // ruht der Stift, gibt er den Blick frei
    if (!z.w && !z.pause && !z.aus && (z.ruh -= dt) <= 0) { if (z.i < z.n - 1) { zeigen(z.i + 1, true); z.ruh = z.spricht ? 1e9 : 3; } else if (!naechster()) { z.ruh = .2; if (z.ende) { z.aus = true; if (z.beiEnde) z.beiEnde(); } } }
    // Das Blatt wandert mit: Die Stelle, um die es geht, bleibt im Blick
    const voll = Math.max(0, z.y + 16 - z.hoch), m = z.St[z.i]; if (!z.hand && m) { let r = z.rollZiel; if (m.y1 + 20 - r > z.hoch) r = m.y1 + 30 - z.hoch; if (m.y0 - 10 < r) r = m.y0 - 30; if (z.w && z.stift[1] < r + 20) r = z.stift[1] - 50; const an = z.St.map((q) => q.y0 - 8).find((y) => y >= r - 2); if (r > 0 && an !== undefined && an <= m.y0 - 8) r = an; z.rollZiel = klemm(r, 0, Math.max(voll, r)); } const passt = z.hoch / (z.y + 14), klein = z.aus && !z.hand && passt < 1 && passt >= .6; if (klein) z.rollZiel = 0; z.mass += ((klein ? passt : 1) - z.mass) * Math.min(1, dt * 5); z.roll += (z.rollZiel - z.roll) * Math.min(1, dt * 6);
    z.markA += ((m ? 1 : 0) - z.markA) * Math.min(1, dt * 5); if (m) { const e = Math.min(1, dt * 8); z.m0 = z.m0 === undefined ? m.y0 : z.m0 + (m.y0 - z.m0) * e; z.m1 = z.m1 === undefined ? m.y1 : z.m1 + (m.y1 - z.m1) * e; } for (const f of z.funken) { f.t += dt; f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 120 * dt; } z.funken = z.funken.filter((f) => f.t < .6);
  }
  function fueller(g, x, y, h) {   // Feder, Griff, Schaft, dazu ein weicher Schatten auf dem Blatt
    g.save(); g.translate(x + h * 5, y - h * 9); g.save(); g.translate(8 + h * 8, 8 + h * 11); g.rotate(.78); for (const [w, a] of [[16, .05], [11, .06], [6, .07]]) { g.fillStyle = `rgba(0,0,20,${a})`; g.beginPath(); g.roundRect(-w / 2, -132, w, 128, w / 2); g.fill(); } g.restore(); g.rotate(.62);
    const f = g.createLinearGradient(-8, 0, 8, 0); f.addColorStop(0, '#16204f'); f.addColorStop(.35, '#4a63c9'); f.addColorStop(.5, '#8fa4f2'); f.addColorStop(1, '#0f1738');
    g.fillStyle = '#c9a45a'; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-5, -12, -4.6, -21); g.lineTo(4.6, -21); g.quadraticCurveTo(5, -12, 0, 0); g.fill(); g.strokeStyle = '#5b4518'; g.lineWidth = .8; g.beginPath(); g.moveTo(0, -2); g.lineTo(0, -14); g.stroke(); g.beginPath(); g.arc(0, -15, 1.2, 0, 7); g.stroke();
    g.fillStyle = '#10162f'; g.beginPath(); g.moveTo(-4.8, -21); g.lineTo(-7, -46); g.lineTo(7, -46); g.lineTo(4.8, -21); g.fill(); g.fillStyle = f; g.beginPath(); g.moveTo(-7.4, -49); g.lineTo(-7, -138); g.quadraticCurveTo(0, -147, 7, -138); g.lineTo(7.4, -49); g.fill(); g.fillStyle = '#d9b76c'; g.fillRect(-7.4, -49, 14.8, 3); g.fillRect(-7.2, -112, 14.4, 2.2); g.restore();
  }
  function bild(dt) {
    const c = $('#zettel'); if (!Z || c.hidden) return; takt(dt); const z = Z, d = z.dpr, B = Math.round(z.W * d), h1 = z.hoch + 60, hh = Math.round(h1 * d); if (c.width !== B || c.height !== hh) { c.width = B; c.height = hh; }
    const g = c.getContext('2d'), e = 1 - Math.pow(1 - z.da, 3); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, z.W, h1); g.globalAlpha = Math.min(1, z.da * 1.6); g.translate(z.W / 2, 22 + z.hoch / 2 + (1 - e) * 70); g.rotate(-.006 - .05 * (1 - e)); g.scale(.92 + .08 * e, .92 + .08 * e); g.translate(-z.b / 2, -z.hoch / 2); { const t = g.getTransform(); z.blattLage = [t.a, t.b, t.c, t.d, t.e, t.f]; }
    g.save(); g.shadowColor = 'rgba(0,0,0,.42)'; g.shadowBlur = 24 * d; g.shadowOffsetY = 10 * d; g.fillStyle = '#fbf8ee'; g.beginPath(); g.roundRect(0, 0, z.b, z.hoch, 7); g.fill(); g.restore(); g.save(); g.beginPath(); g.roundRect(0, 0, z.b, z.hoch, 7); g.clip(); z.papier(g, z.b, z.hoch, z.roll); g.translate((z.b - z.b * z.mass) * .3, 0); g.scale(z.mass, z.mass);
    if (z.markA > .01 && z.m0 !== undefined) { g.fillStyle = `rgba(255,214,74,${.3 * z.markA})`; g.beginPath(); g.roundRect(RAND - 6, z.m0 - z.roll, z.b - RAND - 2, z.m1 - z.m0, 8); g.fill(); }
    const sy = Math.max(0, Math.round(z.roll * d)), sh = Math.min(Math.round(z.hoch / z.mass * d), z.tinte.height - sy); g.globalCompositeOperation = 'multiply'; if (sh > 0) g.drawImage(z.tinte, 0, sy, z.tinte.width, sh, 0, 0, z.b, sh / d); g.globalCompositeOperation = 'source-over';
    g.setTransform(...z.blattLage); const l = g.createLinearGradient(0, 0, z.b, z.hoch); l.addColorStop(0, 'rgba(255,246,214,.28)'); l.addColorStop(.5, 'rgba(255,255,255,0)'); l.addColorStop(1, 'rgba(40,40,90,.13)'); g.fillStyle = l; g.fillRect(0, 0, z.b, z.hoch); g.restore();
    for (const f of z.funken) { g.globalAlpha = (1 - f.t / .6) * .8; g.fillStyle = f.f; g.beginPath(); g.arc(f.x, f.y - z.roll, 1.4, 0, 7); g.fill(); } g.globalAlpha = 1; if (z.da > .5 && !z.aus) fueller(g, klemm(z.stift[0], 0, z.b), klemm(z.stift[1] - z.roll, 0, z.hoch), z.hebt || 0);
  }
  window.Zettel = {
    setze, teilen, bild, da: () => !!Z, stand: () => (Z ? { i: Z.i, n: Z.n, alle: Z.St.length, pause: Z.pause, aus: Z.aus, fertig: Z.w ? Math.max(0, Z.n - 1) : Z.n, ergebnis: ((q) => (q && q.gross && q.klar && !/\?/.test(q.klar) ? q.klar : ''))(Z.St.length && Z.St[Z.St.length - 1].q) } : null),
    neu(k, W, oben, unten, o) { this.weg(); Z = new Blatt(k, W, oben, unten); Object.assign(Z, { bis: Infinity }, o); const c = $('#zettel'); c.hidden = false; c.style.top = oben - 22 + 'px'; c.style.height = unten - oben + 60 + 'px'; schreiben(Z.kopfS, -1); if (o.sofort) { Z.da = 1; fertigZiehen(); } },
    schritt(q) { if (!Z) return; Z.schritt(q); Z.aus = false; if (Z.sofort && Z.n < Z.bis) { const s = Z.St[Z.n++]; for (const t of s.S) Z.zug(t, 1, t.P.length); } },
    ende() { if (!Z) return; Z.ende = true; if (Z.sofort && Z.n < Z.St.length) { Z.sofort = false; if (Z.n) { zeigen(Z.n - 1, false); Z.ruh = 1.5; } else Z.ruh = .2; } else if (Z.sofort && Z.St.length) { zeigen(Z.St.length - 1, false); Z.aus = true; if (Z.beiEnde) Z.beiEnde(); } },
    springen(k) { if (Z && Z.St[k]) { zeigen(k, false); Z.pause = k < Z.St.length - 1; Z.aus = !Z.pause; } },
    weiter() { if (!Z) return; Z.pause = false; if (Z.w) { still(); fertigZiehen(); return; } if (Z.i < Z.n - 1) { zeigen(Z.i + 1, true); Z.aus = false; Z.ruh = Z.spricht ? 1e9 : 4; } else naechster(); },
    zurueck() { if (!Z || Z.i < 1) return; if (Z.w) fertigZiehen(); zeigen(Z.i - 1, true); Z.pause = true; },
    pausieren() { if (!Z) return; if (Z.aus && Z.n) { Z.aus = false; Z.pause = false; zeigen(0, true); Z.ruh = Z.spricht ? 1e9 : 3; return; } Z.pause = !Z.pause; if (Z.pause) still(); else Z.ruh = Math.min(Z.ruh, .3); },
    stimmeNeu() { if (Z && Z.i >= 0) { if (Z.stimme()) { const r = Z.w; zeigen(Z.i, true); if (!r && Z.spricht) Z.ruh = 1e9; } else still(); } },
    tippen(y) { if (!Z) return; const yy = (y - Z.oben) / Z.mass + Z.roll, k = Z.w ? -1 : Z.St.findIndex((s, i) => i < Z.n && yy >= s.y0 && yy < s.y1); if (k >= 0 && k !== Z.i) { zeigen(k, true); Z.pause = true; } else this.weiter(); },
    rollen(d) { if (Z) { Z.hand = true; Z.rollZiel = klemm(Z.rollZiel - d, 0, Math.max(0, Z.y + 16 - Z.hoch)); } }, ganz: () => (Z ? Z.ganz() : null), weg() { if (Z) { window.Rundgang.stumm(); Z = null; } const c = $('#zettel'); if (c) c.hidden = true; },
    // Aus dem eingebauten Rechner: Gleichungen werden ohne Claude zum Zettel
    ausPlan(p) { const K = p && p.plan[0] && p.plan[0][1].kopf; if (!K || !K.zeilen || K.zeilen.length < 2) return null; return { ...p, graph: p, welt: 'galaxie', hinweis: undefined, plan: [[10, { kopf: { art: 'zettel', titel: 'Aufgabe: nach x auflösen', mass: K.zeilen.length < 6 ? 1.4 : 1.15 } }], ...K.zeilen.filter((z, i) => !(K.zeilen[i + 1] && K.zeilen[i + 1].ergebnis && K.zeilen[i + 1].klar === z.klar && K.zeilen.length > 2)).map((z) => [10, { schritt: z.ergebnis ? { satz: z.ganz.in, gross: true, name: z.name, info: z.info, klar: z.klar } : { l: z.l, r: z.r, rand: z.op, name: z.name, info: z.info, klar: z.klar } }])] }; },
  };
})();
