/* Große Zahlen zum Hineinzoomen. Ein Dreiecksgitter, in dem jeder Punkt für gleich viele steht; bei jeder Stufe
   teilt er sich in neun. Nach Faktor 3 sieht das Gitter genauso aus wie vorher, deshalb reichen immer dieselben Teilchen. */
(() => {
  'use strict';
  const Z = window.Zeichner.prototype, klemm = (v, a, b) => Math.max(a, Math.min(b, v)), glatt = (a, b, x) => { const t = klemm((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  const rund = (v) => { if (v < 1.5) return 1; const p = 10 ** Math.max(0, Math.floor(Math.log10(v)) - 2); return Math.round(v / p) * p; };
  // Startbild: ein Feld aus Punkten, in der Mitte zoomt einer groß heraus
  window.Zeichner.prototype.zahlenfeld = function () {
    const s = this.s, r = this.mass * .98, d = r / 15, P = []; for (let j = -19; j <= 19; j++) for (let i = -26; i <= 26; i++) { const x = (i + (j & 1) / 2) * d, y = j * .866 * d, a = Math.hypot(x, y) / r; if (a > 1) continue; const nah = 1 - a, c = this.ton((i * 7 + j * 13) % 11 === 0 ? 1 : 0), n = 1 + Math.round(nah * nah * 46), g = d * (.16 + .36 * nah); for (let q = 0; q < n; q++) { const w = q * 2.4, e = Math.sqrt(q / n) * g; P.push(x + Math.cos(w) * e, y + Math.sin(w) * e, 0, 0, 0, 0, ...c, .95, Math.max(1.5, g / Math.sqrt(n) * 1.15)); } }
    s.teil(P, { id: 1, spin: 1, zug: .9, dauer: 1, reihe: (q, j) => Math.hypot(q[j], q[j + 1]) / r });
  };
  const kurz = (v) => { v = rund(v); return v === 1e12 ? '1\u00a0Billion' : v === 1e9 ? '1\u00a0Milliarde' : v === 1e6 ? '1\u00a0Million' : v >= 1e12 ? (v / 1e12).toLocaleString('de-DE', { maximumFractionDigits: 2 }) + '\u00a0Billionen' : v >= 1e9 ? (v / 1e9).toLocaleString('de-DE', { maximumFractionDigits: 2 }) + '\u00a0Milliarden' : v >= 1e6 ? (v / 1e6).toLocaleString('de-DE', { maximumFractionDigits: 1 }) + '\u00a0Millionen' : v.toLocaleString('de-DE'); };

  Z.mengeAnfang = function () {
    const k = this.k, s = this.s, n = Math.max(1, k.zahl), yz = this.o; this.o += 66; const G = k.gruppen || [], unten = G.length ? Math.ceil(G.length / 2) * 25 + 6 : 0, H = (this.u - unten - this.o) / 2, B = (this.r - this.l) / 2, my = this.o + H;
    const L = Math.max(0, Math.ceil(Math.log(n / 2300) / Math.log(9))), nK = n / 9 ** L, d = Math.sqrt(4 * B * H / nK / .866), fein = d / 3;
    s.versetzen(s.mitte[0], s.mitte[1] + my); this.verschieben(-my); this.verschoben = my; const yo = (y) => y - my;
    const ende = Math.log(Math.max(1.01, H * 2.3 / d)) / Math.log(3), M = this.menge = { L, d, u: 0, ziel: 0, max: L + ende, stufe: -1, K: [], zEnd: 3 ** ende };
    // Grenzen der Gruppen: wellige senkrechte Bänder nach Anteil. Die Mitte, auf die gezoomt wird, liegt immer tief in einer Gruppe.
    const summe = G.reduce((a, g) => a + g.zahl, 0) || 1, rest = Math.max(0, 1 - summe / n), R = []; let a = 0; for (const g of G) { R.push([a, a + g.zahl / Math.max(n, summe), this.ton(g.ton)]); a += g.zahl / Math.max(n, summe); } if (rest > .005 || !G.length) R.push([a, 1.01, G.length ? rgb(this.w.leise).map((v) => v * .8) : this.ton(0)]);
    const mitteG = R.find((r) => r[0] <= .5 && r[1] > .5) || R[0], schub = klemm(.5, mitteG[0] + Math.min(.06, (mitteG[1] - mitteG[0]) / 2), mitteG[1] - Math.min(.06, (mitteG[1] - mitteG[0]) / 2)) - .5;
    const farbe = (x, y) => { const t = klemm((x + B) / (2 * B) + schub * Math.exp(-((x / B) ** 2) * 6) + .012 * Math.sin(y * .05) + .008 * Math.sin(y * .13 + 1), 0, .999); return (R.find((r) => t >= r[0] && t < r[1]) || R[R.length - 1])[2]; }; this.mengeFarbe = farbe; this.mengeR = R;
    const P = [], F = [], jm = Math.ceil(H / (fein * .866)) + 1; const zeig = L > 0;
    for (let j = -jm; j <= jm; j++) for (let i = -Math.ceil(B / fein + Math.abs(j) / 2) - 1; i <= Math.ceil(B / fein + Math.abs(j) / 2) + 1; i++) { const x = (i + j / 2) * fein, y = j * .866 * fein; if (Math.abs(x) > B || Math.abs(y) > H) continue; const grob = i % 3 === 0 && j % 3 === 0; if (!grob && !zeig) continue; (grob ? P : F).push(x, y, 0, 0, 0, 0, ...farbe(x, y), .95, klemm(d * .5, 2.2, 8)); }
    M.p = s.teil(P, { id: 1, spin: 1, zug: 1.5, dauer: .9, reihe: (q, j) => Math.hypot(q[j], q[j + 1]) / Math.hypot(B, H) }); M.f = s.teil(F, { id: 2, spin: 1, dauer: .5 }); s.feld = [B + 2, H + 2, 0, 0]; s.punkt = 1; s.yaw = s.kipp = 0;
    // Am Ende der Reise wird aus dem letzten Punkt eine Gestalt
    const form = window.Formen && window.Formen.lager.get(k.form); if (form) { const Q = [], m = Math.min(H * .92, B * .8) / M.zEnd, c = this.ton(1), N = Math.min(7000, form.n), o = window.FORMEN[k.form]; for (let i = 0; i < N; i++) { const j = i * 3, l = .62 + .5 * Math.max(0, form.N[j] * -.46 + form.N[j + 1] * -.6 + form.N[j + 2] * .65); Q.push(form.P[j] * m, form.P[j + 1] * m, form.P[j + 2] * m, 0, 0, 0, ...c.map((v, e) => Math.min(1, (v * .72 + form.C[j + e] * .28) * l)), 1, 2.2); } M.g = s.teil(Q, { id: 3, spin: 1, dauer: .5 }); void o; }
    this.ziffern = []; const wert = () => n / 9 ** Math.min(M.u, M.max), leise = rgb(this.w.leise); const T = []; this.text(T, k.wer || '', this.l, yo(yz + 33), { px: 17, farbe: leise, max: this.r - this.l - (zeig ? this.breite(`1 Punkt = ${kurz(9 ** L)}`, 15, 400) + 12 : 0) }); s.teil(T, { id: 9996, zug: .3 });
    this.zifferBauen(() => (M.u > M.max - .12 ? k.einer || 'Einer davon' : kurz(wert())), this.l, yo(yz - 6), { px: 33, gew: 800, farbe: this.ton(1), max: this.r - this.l });
    if (zeig) this.zifferBauen(() => { const pp = 9 ** Math.max(0, L - Math.floor(M.u)); return pp <= 1 ? 'jeder Punkt ist einer' : `1 Punkt = ${kurz(pp)}`; }, this.r, yo(yz + 35), { px: 15, farbe: leise, aus: 'rechts' });
    G.forEach((g, i) => { const b = B, x = Math.round(this.l + (i % 2) * b), y = Math.round(yo(this.u - unten + 8 + Math.floor(i / 2) * 25)), Q = [], c = this.ton(g.ton), id = s.naechste = Math.max(s.naechste, 10) + 1; for (let q = 0; q < 46; q++) { const w = q * 2.4, r = Math.sqrt(q / 46) * 5.5; Q.push(x + 6 + Math.cos(w) * r, y + 10 + Math.sin(w) * r, 0, 0, 0, 0, ...c, 1, 2); } this.text(Q, g.name, x + 18, y, { px: 16, max: b - 24 }); s.teil(Q, { id, zug: .3 });
      const wo = R[i]; this.treffer.push({ id, name: g.name, wert: g.anzeige || kurz(g.zahl), info: g.info, d: (X, Y) => (Y > y - 4 && Y < y + 22 && X > x - 4 && X < x + b ? -5 : M.u < .4 && Math.abs(Y) < H && farbe(X, Y) === wo[2] ? 0 : 999) }); });
    s.vorBild = (dt) => this.mengeTakt(dt);
  };
  // 0 = alle, 1 = einer
  Z.mengeZiel = function (t) { if (this.menge) { this.menge.ziel = klemm(t, 0, 1) * this.menge.max; } };
  Z.mengeTakt = function (dt) {
    const M = this.menge, s = this.s; if (!M) return; const alt = M.u; M.u += (M.ziel - M.u) * Math.min(1, dt * 7); if (Math.abs(M.ziel - M.u) < 1e-3) M.u = M.ziel;
    const stufe = Math.min(M.L, Math.floor(M.u + 1e-9)), f = M.u - stufe; s.zoom = 3 ** f; s.feld[2] = stufe < M.L ? glatt(.12, .95, f) : 0; s.punkt = stufe < M.L ? 1 : 1 + glatt(0, 1.6, f) * 1.6; s.feld[3] = M.g ? glatt(M.max - .55, M.max - .08, M.u) : 0;
    if (stufe !== M.stufe) {   // Gitter springt unsichtbar zurück, nur die Farben ziehen mit
      M.stufe = stufe; const t = 3 ** stufe, [, B, , , Cb] = s.d; if (stufe || M.gefaerbt) for (const L of [M.p.liste, M.f.liste]) for (const i of L) { const c = this.mengeFarbe(B[i * 4] / t, B[i * 4 + 1] / t); Cb[i * 4] = c[0]; Cb[i * 4 + 1] = c[1]; Cb[i * 4 + 2] = c[2]; } M.gefaerbt = true; s.neu.add(4);
    }
    M.uhr = (M.uhr || 0) + dt; if ((M.uhr > .14 && M.u !== alt) || (M.u === M.ziel && alt !== M.u)) { M.uhr = 0; for (const z of this.ziffern) z.setze(); }
  };
})();
