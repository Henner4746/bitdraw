/* Reise: hineinfallen, und es hört nicht auf. Weltall → Galaxie → Erde → Mensch → Zelle → Atom.
   Jede Ebene füllt das Bild. Wer weiter hineinzoomt, fliegt durch ihre Teilchen, und dieselben Teilchen bauen die nächste.
   Hier stehen auch die Formen, für die es keine Modelle gibt: Sie werden gerechnet, nicht geladen. */
(() => {
  'use strict';
  const Z = window.Zeichner.prototype, K = window.FORMEN, klemm = (v, a, b) => Math.max(a, Math.min(b, v)), glatt = (a, b, x) => { const t = klemm((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, G = 2.399963;
  const zufall = (q) => () => { q = (q + 0x6D2B79F5) | 0; let t = Math.imul(q ^ (q >>> 15), 1 | q); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }, glocke = (r) => (r() + r() + r() - 1.5) / 1.5;
  const kugel = (P, x, y, z, R, c, n, f) => { for (let i = 0; i < n; i++) { const v = 1 - 2 * (i + .5) / n, q = Math.sqrt(1 - v * v), t = i * G, a = Math.cos(t) * q, b = Math.sin(t) * q, e = f ? f(a, v, b) : 1; P.push(x + a * R, y + v * R, z + b * R, a, v, b, c[0] * e, c[1] * e, c[2] * e); } };
  const BAU = {
    kosmos() {   // Galaxienhaufen an den Knoten, dazwischen geschwungene Fäden, dazu feiner Staub
      const r = zufall(7), P = [], N = []; for (let v = 0; N.length < 190 && v < 9000; v++) { const p = [r() * 2 - 1, r() * 2 - 1, r() * 2 - 1], l = Math.hypot(...p); if (l < 1 && N.every((q) => Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) > .13)) N.push([...p, .3 + Math.pow(r(), 3) * 1.6]); }
      const stern = (p, s, c, e) => P.push(p[0] + glocke(r) * s, p[1] + glocke(r) * s, p[2] + glocke(r) * s, 0, 0, 0, c[0] * e, c[1] * e, c[2] * e), WARM = [1.35, .98, .62], BLAU = [.34, .46, 1.05], LILA = [.72, .4, .98];
      N.forEach((a, i) => { for (let q = 0; q < 26 * a[3]; q++) stern(a, .016 + .03 * a[3] * r(), WARM, .55 + r() * .75); const L = N.map((b, j) => [Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), j]).filter((e) => e[1] !== i).sort((e, f) => e[0] - f[0]).slice(0, 3); for (const [l, j] of L) { if (j < i && r() < .5) continue; const b = N[j], m = [0, 1, 2].map((e) => (a[e] + b[e]) / 2 + (r() - .5) * l * .7), dick = .2 + r() * .9, c = r() < .6 ? BLAU : LILA; for (let q = 0; q < l * 330 * dick; q++) { const t = r(), u = 1 - t; stern([0, 1, 2].map((e) => a[e] * u * u + 2 * m[e] * u * t + b[e] * t * t), .012 + .05 * Math.sin(Math.PI * t) * r(), c, .42 + r() * .5); } } });
      for (let q = 0; q < 2600; q++) { const p = [r() * 2 - 1, r() * 2 - 1, r() * 2 - 1]; if (Math.hypot(...p) < 1) stern(p, .02, BLAU, .24 + r() * .22); } return { P, ab: .0052 };
    },
    galaxie() {   // zwei Hauptarme, Balken, breite Sternenscheibe, rosa Gasnebel, dunkle Staubbänder innen an den Armen
      const r = zufall(3), P = []; while (P.length < 9 * 28000) {
        const a = r(); if (a < .17) { const q = Math.pow(r(), 1.5) * .26, w = r() * 6.283, h = glocke(r) * .12 * Math.exp(-q * 5), e = .5 + r() * .42, x = Math.cos(w) * q * 1.5, z = Math.sin(w) * q * .72; P.push(x * .87 - z * .5, h, x * .5 + z * .87, 0, 0, 0, 1.42 * e, 1.06 * e, .62 * e); continue; }
        if (a < .42) { const q = Math.pow(r(), .62), w = r() * 6.283, e = (.26 + r() * .34) * (1.15 - q * .4); P.push(Math.cos(w) * q, glocke(r) * .025, Math.sin(w) * q, 0, 0, 0, .78 * e, .74 * e, 1.02 * e); continue; }
        const q = .17 + Math.pow(r(), .8) * .83, arm = r() < .8 ? Math.floor(r() * 2) * 3.1416 : 1.5 + Math.floor(r() * 2) * 3.1416, neben = arm !== 0 && arm !== 3.1416, d = glocke(r), w = .5 + arm + Math.log(q / .17) * 3.1 + d * (neben ? .5 : .36), staub = !neben && d < -.18 && d > -.42; if (staub && r() < .75) continue;
        const rosa = !neben && r() < .06, jung = r() < .35 + q * .45, e = (.36 + r() * .5) * (neben ? .72 : 1.12 - Math.abs(d) * .4), c = rosa ? [1.6, .42, .74] : jung ? [.5, .74, 1.5] : [1.15, .95, .78]; P.push(Math.cos(w) * q, glocke(r) * .022, Math.sin(w) * q, 0, 0, 0, c[0] * e, c[1] * e, c[2] * e);
      } return { P, ab: .0068 };
    },
    sonnensystem() {
      const r = zufall(5), P = [], D = [[.17, .011, [.72, .66, .6], 1], [.235, .02, [.98, .84, .56], 2.3], [.305, .021, [.35, .62, 1], 4.4], [.38, .015, [.95, .45, .28], .4], [.53, .058, [.9, .72, .54], 5.35], [.67, .048, [.96, .84, .58], 2.75], [.81, .032, [.6, .88, .94], .95], [.95, .031, [.34, .5, 1], 3.75]];
      kugel(P, 0, 0, 0, .1, [1.7, 1.25, .55], 2600); for (let i = 0; i < 1500; i++) { const q = .1 + Math.pow(r(), 2.6) * .07, v = r() * 2 - 1, t = r() * 6.283, o = Math.sqrt(1 - v * v); P.push(Math.cos(t) * o * q, v * q, Math.sin(t) * o * q, 0, 0, 0, 1.6, .95, .3); }
      for (const [R, g, c, w] of D) { const n = Math.round(R * 1150); for (let i = 0; i < n; i++) { const t = i / n * 6.283, d = Math.abs(Math.atan2(Math.sin(t - w), Math.cos(t - w))), e = .5 + .75 * Math.exp(-d * 1.1); P.push(Math.cos(t) * R, 0, Math.sin(t) * R, 0, 0, 0, .52 * e, .62 * e, .98 * e); } kugel(P, Math.cos(w) * R, 0, Math.sin(w) * R, g, c, Math.round(260 + g * g * 5.4e5), g > .05 ? (a, v) => .84 + .2 * Math.sin(v * 13) : null); if (R === .67) for (let i = 0; i < 1300; i++) { const t = i * G, q = .063 + .032 * Math.sqrt((i + .5) / 1300); P.push(Math.cos(w) * R + Math.cos(t) * q, Math.sin(t) * q * .32, Math.sin(w) * R + Math.sin(t) * q, 0, -.6, .4, .9, .78, .58); } }
      for (let i = 0; i < 1500; i++) { const t = r() * 6.283, q = .435 + glocke(r) * .035; P.push(Math.cos(t) * q, glocke(r) * .008, Math.sin(t) * q, 0, 0, 0, .5, .46, .42); } return { P, ab: .0066 };
    },
    wassermolekuel() { const P = [], w = .912; kugel(P, 0, -.12, 0, .56, [.93, .16, .13], 12000); for (const s of [-1, 1]) { const a = Math.sin(w) * .62 * s, b = -.12 + Math.cos(w) * .62; const Q = []; kugel(Q, a, b, 0, .37, [.93, .94, .98], 6000); for (let i = 0; i < Q.length; i += 9) if (Math.hypot(Q[i], Q[i + 1] + .12, Q[i + 2]) > .555) P.push(...Q.slice(i, i + 9)); } return { P, ab: .0155 }; },
    atom() {
      const r = zufall(11), P = []; for (let i = 0; i < 17000; i++) { const innen = i < 4200, q = innen ? .3 + glocke(r) * .13 : .76 + glocke(r) * .24, v = r() * 2 - 1, t = r() * 6.283, o = Math.sqrt(1 - v * v), e = (.5 + r() * .7) * Math.exp(-Math.abs(q - (innen ? .3 : .76)) * 5); P.push(Math.cos(t) * o * q, v * q, Math.sin(t) * o * q, 0, 0, 0, ...(innen ? [.5 * e, 1.5 * e, 1.5 * e] : [.5 * e, .72 * e, 1.7 * e])); }
      const E = [[.3, .4, .5], [.3, 3.5, -.45], [.76, .3, .62], [.76, 1.9, -.5], [.76, 3.4, .35], [.76, 5, -.25]]; for (const [R, t, v] of E) { const o = Math.sqrt(1 - v * v); kugel(P, Math.cos(t) * o * R, v * R, Math.sin(t) * o * R, .034, [1.3, 1.6, 1.9], 520); } kugel(P, 0, 0, 0, .05, [1.8, .8, .4], 900); return { P, ab: .0066 };
    },
    atomkern() { const P = [], L = []; for (let i = 0; i < 12; i++) { const v = 1 - 2 * (i + .5) / 12, o = Math.sqrt(1 - v * v), t = i * G; L.push([Math.cos(t) * o * .56, v * .56, Math.sin(t) * o * .56]); } L.forEach((p, i) => kugel(P, ...p, .36, i % 2 ? [.95, .24, .18] : [.36, .5, .86], 2300)); return { P, ab: .0215 }; },
  };
  const INFO = { kosmos: ['Weltall', 'weltall universum kosmos', -.25], galaxie: ['Galaxie', 'galaxie galaxien milchstraße milchstrasse spiralgalaxie', -.72], sonnensystem: ['Sonnensystem', 'planetensystem', -.48], wassermolekuel: ['Wassermolekül', 'wassermolekül wassermoleküle h2o molekül', 0], atom: ['Atom', 'atom atome atommodell elektronenhülle kohlenstoffatom', -.2], atomkern: ['Atomkern', 'atomkern atomkerne protonen neutronen kernkraft', -.2] };
  for (const id in BAU) K[id] = { n: INFO[id][0], w: INFO[id][1].split(' '), k: INFO[id][2], d: -.3, p: {}, g: id === 'galaxie' || id === 'sonnensystem' ? [1, .12, 1] : [1, 1, 1], q: ['BitDraw, selbst gerechnet', 'CC0', 'https://creativecommons.org/publicdomain/zero/1.0/'], perle: 1, frei: 1, eigen: 1, ...(id === 'atomkern' ? { l: ['atmet', 2.4, .5] } : id === 'wassermolekuel' ? { l: ['schaukelt', 2, 1.6] } : {}) };
  window.Formen.bauen = (id) => {
    const { P, ab } = BAU[id](), n = P.length / 9, f = { n, P: new Float32Array(n * 3), N: new Float32Array(n * 3), C: new Float32Array(n * 3), S: new Float32Array(n).fill(1), T: null, ab }, O = Array.from({ length: n }, (_, i) => i), r = zufall(1); for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [O[i], O[j]] = [O[j], O[i]]; }   // gemischt, damit weniger Teilchen überall dünner werden
    O.forEach((o, i) => { for (let j = 0; j < 3; j++) { f.P[i * 3 + j] = P[o * 9 + j]; f.N[i * 3 + j] = P[o * 9 + 3 + j]; f.C[i * 3 + j] = P[o * 9 + 6 + j]; } }); return f;
  };

  // Größen so, dass man sie sich vorstellen kann
  const zwei = (v) => { const p = 10 ** (Math.floor(Math.log10(v)) - 1); return Math.round(v / p) * p; }, zahl = (v) => { v = zwei(v); return v >= 1e9 ? (v / 1e9).toLocaleString('de-DE', { maximumFractionDigits: 1 }) + '\u00a0Milliarden' : v >= 1e6 ? (v / 1e6).toLocaleString('de-DE', { maximumFractionDigits: 1 }) + '\u00a0Millionen' : v.toLocaleString('de-DE', { maximumFractionDigits: v < 1 ? 3 : v < 10 ? 1 : 0 }); };
  const groesse = (m) => { const LJ = 9.461e15, nb = '\u00a0'; return m >= LJ * .1 ? zahl(m / LJ) + nb + 'Lichtjahre' : m >= 1000 ? zahl(m / 1000) + nb + 'km' : m >= 1 ? zahl(m) + nb + 'm' : m >= .01 ? zahl(m * 100) + nb + 'cm' : m >= 1e-5 ? zahl(m * 1000) + nb + 'mm' : m >= 1e-7 ? zahl(m * 1e6) + nb + 'Tausendstel mm' : m >= 1e-11 ? zahl(m * 1e9) + nb + 'Millionstel mm' : zahl(m * 1e15) + nb + 'Billionstel mm'; };

  // Startbild zur Parabel: die Kurve leuchtet, gedreht wird sie zur Schale
  Z.schale = function () {
    const s = this.s, m = this.mass * .92, P = [], a = this.ton(0), b = this.ton(1), y = (r) => (.78 - r * r * 1.5) * m; for (let i = 1; i <= 34; i++) { const r = i / 34, n = Math.round(r * 250); for (let j = 0; j < n; j++) { const w = j / n * 6.283, e = .22 + .3 * r; P.push(Math.cos(w) * r * m, y(r), Math.sin(w) * r * m, 0, 0, 0, ...a, e, 1.5); } }
    for (let i = -520; i <= 520; i++) { const r = i / 520; for (let q = 0; q < 3; q++) P.push(r * m + (Math.random() - .5) * 2, y(r) + (Math.random() - .5) * 2, (Math.random() - .5) * 2, 0, 0, 0, ...b.map((v) => v + (1 - v) * .35), 1, 2.3); }
    for (let i = 0; i < 150; i++) { const u = i / 150; P.push((u * 2 - 1) * m * 1.08, y(0), 0, 0, 0, 0, .8, .85, 1, .5, 1.6, 0, y(0) - u * m * 1.75, 0, 0, 0, 0, .8, .85, 1, .5, 1.6); } s.kipp = -.3; s.wiegen = .9; s.teil(P, { id: 1, spin: 1, zug: .8, dauer: 1, reihe: (q, j) => Math.abs(q[j]) / m });
  };

  const FAKTOR = 11;   // so viel Vergrößerung liegt zwischen zwei Ebenen im Bild
  Z.reiseAnfang = function () {
    const k = this.k, s = this.s, yz = this.o - 4; this.o += 64; s.saumOben = yz + s.mitte[1] + 58; const my = (this.o + this.u) / 2; s.versetzen(s.mitte[0], s.mitte[1] + my); this.verschieben(-my); this.verschoben = my; this.k.breit = this.k.hoch = 1;
    this.mass = Math.min((this.r - this.l) / 2, (this.u - this.o) / 2); this.festAnfang(); this.auf = null; s.kamY = s.kamX = 0; this.zoomZiel = 0;
    const R = this.reise = { S: k.stufen, u: 0, ziel: 0, k: -1, max: k.stufen.length - 1, basis: 1, still: 9, uhr: 0, frei: true };
    const name = () => R.S[Math.max(0, R.k)].name, mass = () => { const u = klemm(R.u, 0, R.max), a = Math.floor(u), f = u - a, S = R.S, b = Math.min(R.max, a + 1); if (f < .06 || f > .94) return 'rund ' + groesse(S[f < .5 ? a : b].groesse); const m = Math.exp(Math.log(S[a].groesse) * (1 - f) + Math.log(S[b].groesse) * f), p = 10 ** Math.floor(Math.log10(m)); return 'Ausschnitt: ' + groesse(Math.round(m / p) * p); };   // unterwegs gilt die Zahl dem Ausschnitt, nicht dem Ding
    this.zifferBauen(name, this.l, yz - 6 - my, { px: 33, gew: 800, farbe: this.ton(s.hell ? 1 : 0), max: this.r - this.l }); this.zifferBauen(mass, this.l, yz + 33 - my, { px: 18, farbe: [1, 3, 5].map((i) => parseInt(this.w.leise.slice(i, i + 2), 16) / 255), max: this.r - this.l });
    s.vorBild = (dt) => this.reiseTakt(dt); this.reiseZeige(0, true);
  };
  // Eine Ebene vorbereiten, in Häppchen, damit nichts ruckelt: Punkte räumlich ordnen, Ausdehnung messen
  const fertig = new Map(), pause = () => new Promise((r) => setTimeout(r, 0));
  function* ordnen(id) {
    const f = window.Formen.lager.get(id), q = K[id], n = Math.min(f.n, 30000), c = Math.cos(q.d), d = Math.sin(q.d), ck = Math.cos(q.k), sk = Math.sin(q.k), Y = new Float32Array(n), X = new Float32Array(n), KA = [1e9, -1e9, 1e9, -1e9, 1e9, -1e9], proben = [], flaeche = [];
    for (let i = 0; i < n; i++) { const j = i * 3, x = f.P[j], y = f.P[j + 1], z = f.P[j + 2]; X[i] = c * x + d * z; Y[i] = ck * y - sk * (-d * x + c * z); if (x < KA[0]) KA[0] = x; if (x > KA[1]) KA[1] = x; if (y < KA[2]) KA[2] = y; if (y > KA[3]) KA[3] = y; if (z < KA[4]) KA[4] = z; if (z > KA[5]) KA[5] = z; if (i % 60 === 0) proben.push([x, y, z]); if (i % 400 === 0) flaeche.push([x, y, z]); if (i % 9000 === 8999) yield; }
    const reihen = Math.max(1, Math.min(63, Math.round(Math.sqrt(n / 14)))), S = new Float64Array(n); for (let i = 0; i < n; i++) S[i] = Math.floor(klemm((Y[i] + 1.8) / 3.6, 0, .9999) * reihen) * 33554432 + Math.floor(klemm((X[i] + 1.8) / 3.6, 0, .9999) * 1024) * 32768 + i; yield; S.sort(); yield;
    const Q = new Float32Array(n * 11); for (let k = 0; k < n; k++) { const i = S[k] % 32768, j = i * 3, o = k * 11; for (let e = 0; e < 3; e++) { Q[o + e] = f.P[j + e]; Q[o + 3 + e] = f.N[j + e]; Q[o + 6 + e] = f.C[j + e]; } Q[o + 9] = f.S[i] < 1 ? .9 : q.perle ? 1 : f.S[i]; if (k % 7000 === 6999) yield; }
    return { Q, n, kasten: KA, proben, flaeche, ab: f.ab * Math.sqrt(f.n / n) };
  }
  const jetztOrdnen = (id) => { if (!fertig.has(id)) { const g = ordnen(id); let r; do r = g.next(); while (!r.done); fertig.set(id, r.value); if (fertig.size > 14) fertig.delete(fertig.keys().next().value); } return fertig.get(id); };
  async function bereiten(id) { if (fertig.has(id) || !(await window.Formen.laden(id))) return; const g = ordnen(id); let r; do { r = g.next(); await pause(); } while (!r.done); fertig.set(id, r.value); if (fertig.size > 14) fertig.delete(fertig.keys().next().value); }
  Z.reiseZeige = function (n, erst) {
    const R = this.reise, S = R.S[n], s = this.s; R.k = n; if (!window.Formen.lager.has(S.form)) { window.Formen.laden(S.form).then((f) => { if (f && this.reise === R && R.k === n) this.reiseZeige(n); }); if (!erst && this.beiStufe) this.beiStufe(n, S); return; }
    const E = jetztOrdnen(S.form), q = K[S.form], m = this.mass, id = s.naechste = Math.max(2, (s.naechste || 2) % 4000) + 1, LB = window.Leben; s.naechste = id + 1;
    R.liste = s.tauschen(R.liste || [], E.Q, E.n, m, Math.max(1.5, E.ab * m * 1.75), id, erst ? .5 : .16, erst ? 1.1 : .7); s.yaw = q.d; s.kipp = q.k; s.matrix(); R.seit = R.zeit || 0;
    this.marken = []; this.proben = E.proben.map((p) => [p[0] * m, p[1] * m, p[2] * m]); this.kasten = E.kasten.map((v) => v * m); this.groesse = [0, 2, 4].map((i) => Math.max(-this.kasten[i], this.kasten[i + 1])); this.unten = this.kasten[3]; s.weit = Math.max(60, 1.15 * Math.hypot(...this.groesse)); s.boden = null; this.boden = true;
    const flaeche = E.flaeche.map((p) => [p[0] * m, p[1] * m, p[2] * m]); this.treffer = [{ id, name: S.name, wert: S.name, info: S.info, flaeche, d: (X, Y) => { let best = 1e9; for (const p of flaeche) { const r = s.schirm(...p); best = Math.min(best, Math.hypot(X + s.mitte[0] - r[0], Y + s.mitte[1] - r[1])); } return best < 24 ? -300 : best; } }];
    s.leben = q.l ? [{ von: id, bis: id, art: LB.ART[q.l[0]], tempo: q.l[1] || 1, st: q.l[2] || 1, c: [0, 0, 0], m, cw: 1, sw: 0, gy: Math.max(.1, q.g[1]) }] : [];
    { const f = window.Formen.lager.get(S.form); s.schein = q.e && f && f.hell ? [f.hell, (Math.min(1, q.e[1]) * m * 2 + 30) * 2.1] : null; } s.wiegen = 0; this.einpassen(); R.basis = this.zoomZiel * .94; this.zoomZiel = 0; s.ur = this.urZiel; this.urZiel = null; s.drehX = 0; s.drehY = 0; this.formen = R.S.map((e) => e.form); if (this.beiStufe) this.beiStufe(n, S);
  };
  Z.reiseSpringen = function (k) { const R = this.reise; if (!R) return; R.ziel = R.u = klemm(k, 0, R.max); R.still = 0; this.reiseZeige(R.u); for (const z of this.ziffern) z.setze(); };
  Z.reiseZiel = function (u) { const R = this.reise; if (R) { R.ziel = klemm(u, 0, R.max); R.still = 0; } };
  Z.reiseTakt = function (dt) {
    const R = this.reise, s = this.s; if (!R || !dt) return; R.still += dt; if (R.still > .55 && R.frei) { const z = Math.round(R.ziel); R.ziel += (z - R.ziel) * Math.min(1, dt * 5); if (Math.abs(z - R.ziel) > .003 && this.beiRollen) this.beiRollen(R.ziel); }   // loslassen rastet auf der nächsten Ebene ein
    const weg = (R.ziel - R.u) * Math.min(1, dt * 6); const v = (R.tempo || 2.4) * dt; R.u += klemm(weg, -v, v); const n = klemm(Math.round(R.u), 0, R.max); if (n !== R.k) this.reiseZeige(n);
    const f = R.u - R.k, nah = glatt(.16, .5, Math.abs(f)); s.zoom = R.basis * Math.pow(FAKTOR, f); R.zeit = (R.zeit || 0) + dt; const q = K[R.S[R.k].form]; if (q.l && q.l[0] === 'atmet' && !q.eigen) s.yaw = q.d + .5 * Math.sin((R.zeit - R.seit) * .55); else s.yaw += dt * .2;   // wer ein Gesicht hat, zeigt es s.scharf = s.ur.slice(); s.scharfZiel = nah * .95; s.knallHalt = true; s.knallZiel = f > 0 ? nah * .3 : 0;
    R.uhr += dt; if (R.uhr > .12) { R.uhr = 0; for (const z of this.ziffern) z.setze(); }
  };
  window.Reise = { groesse, bereiten, EIGEN: Object.keys(BAU) };
})();
