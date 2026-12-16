/* Regler: Wer daran zieht, sieht die Zeichnung sofort antworten. Claude schickt Formeln, gerechnet wird auf dem Handy.
   kopf.regler [{id,name,einheit,von,bis,start,schritt}], kopf.anzeigen [{name,f,einheit,stellen}], dazu "f" an balken und kurve, "lebt" an koerper, vorlage, strom. */
(() => {
  'use strict';
  // ---------- Formeln lesen, ohne eval: Zahlen, Regler-Namen, + - * / ^ ( ), Vergleiche und ein paar Funktionen ----------
  const FN = { sqrt: Math.sqrt, sin: Math.sin, cos: Math.cos, tan: Math.tan, abs: Math.abs, exp: Math.exp, ln: Math.log, log: Math.log10, min: Math.min, max: Math.max, round: Math.round, floor: Math.floor, ceil: Math.ceil };
  function bauen(text, namen) {
    const Z = String(text).slice(0, 240).replace(/·|×/g, '*').replace(/:/g, '/').replace(/−/g, '-').replace(/\*\*/g, '^').match(/\d+(?:\.\d+)?(?:e[+-]?\d+)?|[a-zäöüß_]\w*|<=|>=|[-+*/^(),<>]/gi) || []; let i = 0, tiefe = 0;
    if (Z.join('').length < String(text).slice(0, 240).replace(/\s/g, '').replace(/\*\*/g, '^').length) return null;
    const erwarte = (c) => { if (Z[i++] !== c) throw 0; };
    const atom = () => {
      if (++tiefe > 60) throw 0; const t = Z[i++]; if (t === undefined) throw 0; if (/^\d/.test(t)) { const v = +t; return () => v; }
      if (t === '(') { const e = vergleich(); erwarte(')'); return e; } if (t === '-') { const e = potenz(); return (w) => -e(w); } if (t === '+') return potenz();
      if (t === 'pi') return () => Math.PI; if (FN[t] && Z[i] === '(') { i++; const A = [vergleich()]; while (Z[i] === ',') { i++; A.push(vergleich()); } erwarte(')'); const f = FN[t]; return (w) => f(...A.map((a) => a(w))); }
      if (namen.includes(t)) return (w) => w[t]; throw 0;
    };
    const potenz = () => { const a = atom(); if (Z[i] === '^') { i++; const b = potenz(); return (w) => Math.pow(a(w), b(w)); } return a; };
    const punkt = () => { let a = potenz(); while (Z[i] === '*' || Z[i] === '/') { const o = Z[i++], l = a, r = potenz(); a = o === '*' ? (w) => l(w) * r(w) : (w) => l(w) / r(w); } return a; };
    const strich = () => { let a = punkt(); while (Z[i] === '+' || Z[i] === '-') { const o = Z[i++], l = a, r = punkt(); a = o === '+' ? (w) => l(w) + r(w) : (w) => l(w) - r(w); } return a; };
    const vergleich = () => { const a = strich(), o = Z[i]; if (o === '<' || o === '>' || o === '<=' || o === '>=') { i++; const b = strich(); return (w) => +(o === '<' ? a(w) < b(w) : o === '>' ? a(w) > b(w) : o === '<=' ? a(w) <= b(w) : a(w) >= b(w)); } return a; };
    try { const f = vergleich(); if (i < Z.length) return null; return f; } catch (e) { return null; }
  }
  window.Formel = { bauen };
  const schreib = (v, stellen) => (Number.isFinite(v) ? (Math.abs(v) < .5 / 10 ** stellen ? 0 : v).toLocaleString('de-DE', { minimumFractionDigits: stellen, maximumFractionDigits: stellen }) : '–');
  const Z = window.Zeichner.prototype, klemm = (v, a, b) => Math.max(a, Math.min(b, v));

  Z.reglerAnfang = function (k) {
    this.R = (k.regler || []).map((r) => ({ ...r, ziel: r.start })); this.W = Object.fromEntries(this.R.map((r) => [r.id, r.start])); this.lebend = []; this.ziffern = []; this.reglerNeu = false;
  };
  Z.rechne = function (text) { const f = text && this.R && this.R.length ? bauen(text, this.R.map((r) => r.id)) : null; return f && ((w) => { const v = f(w || this.W); return Number.isFinite(v) ? v : 0; }); };
  // größter Wert im ganzen Reglerbereich, damit Balken nie aus dem Bild laufen
  Z.groesster = function (f) { let m = 0; const [a, b] = this.R, N = 24; for (let i = 0; i <= N; i++) for (let j = 0; j <= (b ? N : 0); j++) m = Math.max(m, f({ ...this.W, [a.id]: a.von + (a.bis - a.von) * i / N, ...(b ? { [b.id]: b.von + (b.bis - b.von) * j / N } : {}) })); return m; };
  Z.reglerSetzen = function (id, v) { const r = this.R && this.R.find((q) => q.id === id); if (r) { r.ziel = v; this.reglerNeu = true; } };
  Z.reglerTakt = function (dt) {
    if (this.kreisel) for (const f of this.kreisel) f(dt);
    if (!this.reglerNeu || !this.lebend || !this.R) return; let ruht = true; for (const r of this.R) { const d = r.ziel - this.W[r.id]; if (Math.abs(d) < (r.bis - r.von) * 1e-4) this.W[r.id] = r.ziel; else { this.W[r.id] += d * Math.min(1, dt * 14); ruht = false; } }
    for (const f of this.lebend) f(); this.uhrZ = (this.uhrZ || 0) + dt; if (ruht || this.uhrZ > .13) { this.uhrZ = 0; for (const z of this.ziffern) z.setze(); } if (ruht) this.reglerNeu = false;
  };

  // ---------- Zahlen, deren Teilchen von Ziffer zu Ziffer wandern ----------
  Z.zifferBauen = function (text, x, y, o) {
    const s = this.s, P = [], t0 = text(); this.text(P, t0, x, y, o); const n = P.length / 11, extra = Math.round(n * .8) + 260; for (let i = 0; i < extra; i++) { const q = Math.floor(Math.random() * n) * 11; for (let j = 0; j < 11; j++) P.push(P[q + j]); }
    const { liste } = s.teil(P, { id: o.id || 9996, zug: .35, dauer: .8 }), z = { alt: t0, setze: () => {
      const t = text(); if (t === z.alt) return; z.alt = t; const Q = [], [, B, , , Cb, T] = s.d; this.text(Q, t, x, y, o); const m = Q.length / 11; if (!m) return;
      liste.forEach((i, k) => { const q = (k < m ? k : Math.floor(Math.random() * m)) * 11; s.starten(i, 0, .06); B[i * 4] = Q[q]; B[i * 4 + 1] = Q[q + 1]; Cb[i * 4] = Q[q + 6]; Cb[i * 4 + 1] = Q[q + 7]; Cb[i * 4 + 2] = Q[q + 8]; Cb[i * 4 + 3] = Q[q + 9]; T[i * 4 + 3] = Q[q + 10]; }); for (const b of [0, 1, 3, 4, 5]) s.neu.add(b);
    } }; this.ziffern.push(z); return z;
  };
  Z.anzeigenBauen = function (A, y) {
    const L = A.slice(0, 2), b = (this.r - this.l) / L.length; L.forEach((a, i) => { const f = this.rechne(a.f); if (!f) return; const x = this.l + b * i, P = [], leise = this.farbeOder ? this.ton(5) : this.ton(0); this.text(P, a.name, x, y, { px: 15, farbe: [1, 3, 5].map((j) => parseInt(this.w.leise.slice(j, j + 2), 16) / 255), max: b - 8 }); this.s.teil(P, { id: 9996, zug: .3 });
      this.zifferBauen(() => schreib(f(), a.stellen || 0) + (a.einheit ? ' ' + a.einheit : ''), x, y + 17, { px: 31, gew: 800, farbe: this.ton(i === 0 ? (this.s.hell ? 1 : 0) : 2), max: b - 8 }); void leise; });
  };

  // ---------- Körper, die mitleben ----------
  Z.beleben = function (listen, lebt, unten, mitte, ids = []) {
    const s = this.s, M = this.mass, F = {}; for (const n of ['gross', 'hoch', 'breit', 'x', 'y', 'dreh', 'mischen']) if (lebt[n]) F[n] = this.rechne(lebt[n]); if (!Object.values(F).some(Boolean)) return;
    const alle = listen.flat(), [, B, , , Cb] = s.d, ort = new Float32Array(alle.length * 3), farbe = new Float32Array(alle.length * 3), c2 = lebt.farbe ? this.ton(lebt.farbe) : null; alle.forEach((i, k) => { for (let j = 0; j < 3; j++) { ort[k * 3 + j] = B[i * 4 + j]; farbe[k * 3 + j] = Cb[i * 4 + j]; } });
    const schilder = this.marken.filter((m) => ids.includes(m.id)).map((m) => ({ m, a: m.anker.slice() }));
    const tu = () => {
      const g = F.gross ? klemm(F.gross(), 0, 6) : 1, h = g * (F.hoch ? klemm(F.hoch(), 0, 6) : 1), br = g * (F.breit ? klemm(F.breit(), 0, 6) : 1), dx = F.x ? klemm(F.x(), -3, 3) * M : 0, dy = F.y ? klemm(F.y(), -3, 3) * M : 0, w = F.dreh ? F.dreh() : 0, c = Math.cos(w), d = Math.sin(w), t = F.mischen && c2 ? klemm(F.mischen(), 0, 1) : 0;
      const hin = (x, y, z) => { let X = (x - mitte[0]) * br, Y = (y - unten) * h; if (w) { const my = (mitte[1] - unten) * h; [X, Y] = [X * c - (Y - my) * d, X * d + (Y - my) * c + my]; } return [mitte[0] + X + dx, unten + Y + dy, mitte[2] + (z - mitte[2]) * br]; };
      alle.forEach((i, k) => { const q = hin(ort[k * 3], ort[k * 3 + 1], ort[k * 3 + 2]); B[i * 4] = q[0]; B[i * 4 + 1] = q[1]; B[i * 4 + 2] = q[2]; if (t || F.mischen) { const l = (farbe[k * 3] + farbe[k * 3 + 1] + farbe[k * 3 + 2]) / 3; for (let j = 0; j < 3; j++) Cb[i * 4 + j] = farbe[k * 3 + j] * (1 - t) + Math.min(1, c2[j] * (.72 + l * .5)) * t; } });
      s.neu.add(1); if (F.mischen) s.neu.add(4); for (const q of schilder) q.m.anker = hin(...q.a); s.altK = NaN; s.fertigUm = Math.max(s.fertigUm || 0, s.zeit + .3);
    }; this.lebend.push(tu); tu();
  };
  // Teile, die sich dauernd drehen: Rotor, Zahnrad, Rad. Tempo in Umdrehungen pro Sekunde, als Zahl oder Formel.
  Z.kreisen = function (listen, k, pos, ids = []) {
    const s = this.s, f = typeof k.tempo === 'number' ? () => k.tempo : this.rechne(k.tempo); if (!f || matchMedia('(prefers-reduced-motion: reduce)').matches) return; const um = (k.um || pos).map((v) => v * this.mass), [, B, N, , Cb] = s.d, alle = listen.flat(), n = alle.length, P = new Float32Array(n * 3), M = new Float32Array(n * 3), A = new Float32Array(n), a = k.achse === 'x' ? [1, 2, 0] : k.achse === 'y' ? [2, 0, 1] : [0, 1, 2], gr = String(k.tempo); this.drehungen = this.drehungen || {};
    alle.forEach((i, q) => { for (let j = 0; j < 3; j++) { P[q * 3 + j] = B[i * 4 + j] - um[j]; M[q * 3 + j] = N[i * 3 + j]; } A[q] = Cb[i * 4 + 3]; if (A[q] > 1.001) Cb[i * 4 + 3] = 1; }); s.neu.add(4);
    // Was um etwas anderes kreist (Mond um Erde), nimmt Schild und Tippfläche mit. Ein Rad auf seiner Achse behält sie.
    const [u0, v0] = a, weit = Math.hypot(...[a[0], a[1]].map((j) => pos[j] * this.mass - um[j])) > this.mass * .15, mit = []; if (weit) { for (const m of this.marken) if (ids.includes(m.id)) mit.push([m.anker = m.anker.slice(), m.anker.slice()]); for (const t of this.treffer) if (ids.includes(t.id) && t.flaeche) for (const p of t.flaeche) mit.push([p, p.slice()]);
      if (this.proben) for (let q = 0; q < n; q += Math.max(1, Math.floor(n / 24))) for (let g = 0; g < 12; g++) { const c = Math.cos(g * Math.PI / 6), e = Math.sin(g * Math.PI / 6), o = [0, 0, 0]; for (let j = 0; j < 3; j++) o[j] = um[j] + P[q * 3 + j]; o[u0] = um[u0] + P[q * 3 + u0] * c - P[q * 3 + v0] * e; o[v0] = um[v0] + P[q * 3 + u0] * e + P[q * 3 + v0] * c; this.proben.push(o); } }   // die ganze Bahn muss ins Bild passen
    const los = s.zeit + .9; this.kreisel = this.kreisel || []; this.kreisel.push((dt) => {
      const d = this.drehungen[gr] = this.drehungen[gr] || { w: 0, z: -1 }; if (d.z !== s.zeit) { d.z = s.zeit; d.w += dt * Math.max(-4, Math.min(4, f())) * Math.PI * 2 * Math.min(1, Math.max(0, s.zeit - los)); } const c = Math.cos(d.w), e = Math.sin(d.w), [u, v] = a;
      for (let q = 0; q < n; q++) { const i = alle[q], x = P[q * 3 + u], y = P[q * 3 + v], nx = M[q * 3 + u], ny = M[q * 3 + v]; B[i * 4 + u] = um[u] + x * c - y * e; B[i * 4 + v] = um[v] + x * e + y * c; N[i * 3 + u] = nx * c - ny * e; N[i * 3 + v] = nx * e + ny * c; }
      for (const [p, o] of mit) { const x = o[u] - um[u], y = o[v] - um[v]; p[u] = um[u] + x * c - y * e; p[v] = um[v] + x * e + y * c; }
      s.neu.add(1); s.neu.add(2); s.altK = NaN;
    });
  };
  Z.stromBeleben = function (id, text) {
    const f = this.rechne(text), s = this.s, M = s.d[6], L = []; if (!f) return; for (let i = 0; i < s.N; i++) if (M[i * 3 + 1] === id && M[i * 3 + 2] > 0) L.push(i); const grund = L.length ? M[L[0] * 3 + 2] : 1;
    const tu = () => { const v = Math.max(1e-6, klemm(f(), 0, 5) * grund); for (const i of L) { const alt = M[i * 3 + 2]; M[i * 3] = (((M[i * 3] + s.zeit * (alt - v)) % 1) + 1) % 1; M[i * 3 + 2] = v; } s.neu.add(6); }; this.lebend.push(tu); tu();
  };

  // ---------- Balken: in voller Länge gebaut, der Regler schiebt sie zusammen ----------
  Z.balkenBeleben = function (liste, f, br0, li, L) {
    const s = this.s, B = s.d[1], ort = liste.map((i) => B[i * 4]); this.lebend.push(() => { const t = klemm(f() / this.k.max, 0, 1) * L / br0; liste.forEach((i, k) => { B[i * 4] = li + (ort[k] - li) * t; }); s.neu.add(1); s.altK = NaN; s.fertigUm = Math.max(s.fertigUm || 0, s.zeit + .3); }); this.lebend[this.lebend.length - 1]();
  };
  window.zahlSchreiben = schreib;
})();
