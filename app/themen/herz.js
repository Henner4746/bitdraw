/* Thema herz. Nur diese Datei gehört dem Thema; Regeln in ../../THEMA.md

   Bildidee: ein Herz, das aus Muskelfasern gewickelt ist und sich beim Schlagen auswringt.
   - Der Körper ist eine einzige weiche Form aus verschmolzenen Rundkegeln (Kammern, Vorhöfe, Herzohren).
     Daraus entstehen ein Netz (verdeckt, was dahinter liegt) und die Teilchen als kurze Striche in Faserrichtung.
   - Solange das Herz zu sehen ist, zeichnet der Schwarm mit einem eigenen Programm (Verdeckung, Striche,
     Herzschlag nacheinander). Beim Themenwechsel hängt es sich selbst wieder aus.
   Koordinaten: x nach rechts im Bild (= linke Körperseite), y nach unten, z zum Betrachter (= vorn). */
(() => {
  'use strict';
  const L = (ms, ...z) => z.map((q) => [ms, q]);
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);

  window.WELTEN.herz = {
    grund: '#16070b', tinte: '#ffeee7', leise: '#eabfb4', flaeche: '#3a141b',
    farben: ['#ff5f48', '#7fa8ff', '#ffb59c', '#ffe0cf', '#f2bb7c', '#8fb4ff'],
    form: 1, add: false, halo: 6, wirbel: 60,
  };

  // ---------- Rechnen ----------
  const plus = (a, b, f = 1) => [a[0] + b[0] * f, a[1] + b[1] * f, a[2] + b[2] * f];
  const minus = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const mal = (a, f) => [a[0] * f, a[1] * f, a[2] * f];
  const punkt = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const kreuz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const lang = (a) => Math.hypot(a[0], a[1], a[2]);
  const norm = (a) => mal(a, 1 / (lang(a) || 1));
  const misch = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const klemm = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const stufe = (a, b, x) => { const t = klemm((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  let saat = 7; const zufall = () => { saat = (saat * 16807) % 2147483647; return saat / 2147483647; };
  const wuerfel = (x, y, z) => { let h = (x * 374761393 + y * 668265263 + z * 1274126177) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  function rauschen(x, y, z) {
    const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), f = (t) => t * t * (3 - 2 * t), a = f(x - X), b = f(y - Y), c = f(z - Z);
    const g = (i, j) => { const p = wuerfel(X, Y + i, Z + j), q = wuerfel(X + 1, Y + i, Z + j); return p + (q - p) * a; };
    const u = g(0, 0), v = g(1, 0), w = g(0, 1), r = g(1, 1), m = u + (v - u) * b, n = w + (r - w) * b; return m + (n - m) * c;
  }

  // ---------- Form des Herzmuskels ----------
  function kegel(a, b, r1, r2) {   // Kugelkappe an beiden Enden, dazwischen glatt
    const ba = minus(b, a), l2 = punkt(ba, ba), rr = r1 - r2, a2 = l2 - rr * rr, il = 1 / l2;
    return (x, y, z) => {
      const px = x - a[0], py = y - a[1], pz = z - a[2], Y = px * ba[0] + py * ba[1] + pz * ba[2], Z = Y - l2;
      const qx = px * l2 - ba[0] * Y, qy = py * l2 - ba[1] * Y, qz = pz * l2 - ba[2] * Y, x2 = qx * qx + qy * qy + qz * qz, y2 = Y * Y * l2, z2 = Z * Z * l2, k = Math.sign(rr) * rr * rr * x2;
      if (Math.sign(Z) * a2 * z2 > k) return Math.sqrt(x2 + z2) * il - r2;
      if (Math.sign(Y) * a2 * y2 < k) return Math.sqrt(x2 + y2) * il - r1;
      return (Math.sqrt(x2 * a2 * il) + Y * rr) * il - r1;
    };
  }
  const ei = (m, r) => (x, y, z) => { const a = (x - m[0]) / r[0], b = (y - m[1]) / r[1], c = (z - m[2]) / r[2], k = Math.sqrt(a * a + b * b + c * c), q = Math.sqrt((a / r[0]) ** 2 + (b / r[1]) ** 2 + (c / r[2]) ** 2); return q ? k * (k - 1) / q : -Math.min(...r); };
  const weich = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k / 4; };

  const LK1 = kegel([.165, .215, -.13], [.41, .74, .12], .305, .145), LK2 = ei([.275, .41, -.04], [.31, .36, .31]);
  const RK1 = kegel([-.17, .34, .10], [.25, .70, .16], .255, .125), RK2 = kegel([-.09, .27, .13], [.075, -.10, .16], .235, .13);
  const RV1 = ei([-.39, .11, -.09], [.215, .29, .235]), RO = kegel([-.34, -.08, .05], [-.11, -.115, .205], .135, .06);
  const LV1 = ei([.08, -.05, -.39], [.32, .20, .19]), LO1 = kegel([.31, -.07, -.24], [.385, .0, -.04], .13, .105), LO2 = kegel([.385, .0, -.04], [.265, -.02, .145], .105, .062);
  const D = { lk: 0, rk: 0, la: 0, ra: 0, v: 0, a: 0, ohr: 0 };
  function form(x, y, z) {
    const lk = weich(LK1(x, y, z), LK2(x, y, z), .10), rk = weich(RK1(x, y, z), RK2(x, y, z), .16);
    const welle = .010 * Math.sin(x * 46 + z * 20) * Math.sin(y * 34 + z * 30);   // gelappter Rand der Herzohren
    const ro = RO(x, y, z) + welle, lo = weich(LO1(x, y, z), LO2(x, y, z), .05) + welle;
    const ra = weich(RV1(x, y, z), ro, .09), la = weich(LV1(x, y, z), lo, .06);
    const g = (lk - rk) / .035, v = weich(lk, rk, .05) + .015 * Math.exp(-g * g), a = weich(ra, la, .03), h = (v - a) / .03;
    D.lk = lk; D.rk = rk; D.la = la; D.ra = ra; D.v = v; D.a = a; D.ohr = Math.min(ro - RV1(x, y, z), lo - LV1(x, y, z));
    return weich(v, a, .03) + .012 * Math.exp(-h * h);
  }
  const gefaelle = (f, p, e = .004) => [f(p[0] + e, p[1], p[2]) - f(p[0] - e, p[1], p[2]), f(p[0], p[1] + e, p[2]) - f(p[0], p[1] - e, p[2]), f(p[0], p[1], p[2] + e) - f(p[0], p[1], p[2] - e)].map((v) => v / (2 * e));
  function auflegen(p, hoch = 0, n = 4) { for (let i = 0; i < n; i++) { const g = gefaelle(form, p), q = punkt(g, g) || 1; p = plus(p, g, -(form(...p) - hoch) / q); } return p; }

  // Netz der Form (Surface Nets), danach jeder Eckpunkt genau auf die Oberfläche gezogen
  function netzen() {
    const c = .036, o = [-.72, -.34, -.66], n = [40, 38, 33], N1 = n[0] + 1, N2 = N1 * (n[1] + 1), F = new Float32Array(N2 * (n[2] + 1)), K = new Int32Array(F.length).fill(-1), P = [], T = [];
    for (let k = 0, i = 0; k <= n[2]; k++) for (let j = 0; j <= n[1]; j++) for (let h = 0; h <= n[0]; h++, i++) F[i] = form(o[0] + h * c, o[1] + j * c, o[2] + k * c);
    const E = []; for (let a = 0; a < 8; a++) for (const b of [1, 2, 4]) if (!(a & b)) E.push([a, a | b]);
    const ab = (a) => (a & 1) + (a & 2 ? N1 : 0) + (a & 4 ? N2 : 0);
    for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let h = 0; h < n[0]; h++) {
      const i = h + j * N1 + k * N2; let m = 0; for (let a = 0; a < 8; a++) if (F[i + ab(a)] < 0) m |= 1 << a; if (!m || m === 255) continue;
      let x = 0, y = 0, z = 0, e = 0; for (const [a, b] of E) if ((m >> a & 1) !== (m >> b & 1)) { const u = F[i + ab(a)], t = u / (u - F[i + ab(b)]); x += (a & 1) + ((b & 1) - (a & 1)) * t; y += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t; z += (a >> 2) + ((b >> 2) - (a >> 2)) * t; e++; }
      K[i] = P.length; P.push(auflegen([o[0] + (h + x / e) * c, o[1] + (j + y / e) * c, o[2] + (k + z / e) * c], 0, 2));
    }
    const A = [1, N1, N2]; for (let k = 1; k < n[2]; k++) for (let j = 1; j < n[1]; j++) for (let h = 1; h < n[0]; h++) { const i = h + j * N1 + k * N2; for (let d = 0; d < 3; d++) if ((F[i] < 0) !== (F[i + A[d]] < 0)) { const u = A[(d + 1) % 3], v = A[(d + 2) % 3], q = [K[i], K[i - u], K[i - u - v], K[i - v]]; T.push([q[0], q[1], q[2]], [q[0], q[2], q[3]]); } }
    return { P, T };
  }

  // ---------- Fasern: schräg um die Längsachse der Kammern gewickelt ----------
  const BASIS = [.02, .06, -.05], SPITZE = [.43, .87, .16], ACHSE = norm(minus(SPITZE, BASIS)), ALEN = lang(minus(SPITZE, BASIS));
  const Q1 = norm(minus([0, 0, 1], mal(ACHSE, ACHSE[2]))), Q2 = kreuz(ACHSE, Q1), STEIL = .85;
  const WICKEL = (() => { const a = [0]; for (let i = 0; i < 200; i++) { const s = -.3 + i / 200 * 1.4, r = .37 * Math.sqrt(Math.max(.012, 1 - ((s - .28) / .76) ** 2)); a.push(a[i] + 1.4 / 200 * ALEN / r); } return (s) => { const t = klemm((s + .3) / 1.4) * 199.9, j = t | 0; return a[j] + (a[j + 1] - a[j]) * (t - j); }; })();
  function faser(p, N) {   // Richtung und Bündel-Koordinate
    const q = minus(p, BASIS), h = punkt(q, ACHSE), r = plus(q, ACHSE, -h), s = h / ALEN, phi = Math.atan2(punkt(r, Q2), punkt(r, Q1)), rund = norm(kreuz(ACHSE, r));
    let t = plus(ACHSE, rund, STEIL); t = norm(plus(t, N, -punkt(t, N)));
    return { t, s, phi, psi: phi - STEIL * WICKEL(s) };
  }
  // Punkte auf gedachte Fäden ziehen, damit aus einzelnen Strichen durchgehende Fasern werden
  const FADEN = 150, VORHOF = { ra: [[-.39, .11, -.09], norm([-.12, 1, .1])], la: [[.08, -.05, -.39], norm([1, .1, .1])] }, ABSTAND = .0155;
  function faden(p) {
    form(...p);
    if (D.v < D.a) { const N = norm(gefaelle(form, p)), w = faser(p, N), u = w.psi / 6.28318 * FADEN, dreh = (Math.round(u) - u) / FADEN * 6.28318, q = minus(p, BASIS), h = punkt(q, ACHSE), r = plus(q, ACHSE, -h); return auflegen(plus(plus(plus(BASIS, ACHSE, h), r, Math.cos(dreh)), kreuz(ACHSE, r), Math.sin(dreh)), 0, 2); }
    const [m, ax] = VORHOF[D.la < D.ra ? 'la' : 'ra'], h = punkt(minus(p, m), ax) + .02 * Math.sin(p[0] * 9 + p[2] * 7); return auflegen(plus(p, ax, Math.round(h / ABSTAND) * ABSTAND - h), 0, 2);
  }
  const buendel = (psi, n, l) => { const u = ((psi / 6.28318 % 1) + 1) % 1 * n, i = Math.floor(u), f = u - i, g = f * f * (3 - 2 * f); const w = (j) => rauschen(((j % n) + n) % n * 7.31 + .5, l, n); return w(i) + (w(i + 1) - w(i)) * g; };

  // Abstand zum nächsten Kranzgefäß (Rasterkarte), wirft einen weichen Schatten auf den Muskel
  let karte = null; const ZELLE = .05, fach = (x, y, z) => Math.floor(x / ZELLE) + Math.floor(y / ZELLE) * 101 + Math.floor(z / ZELLE) * 10201;
  function kartieren(K) { karte = new Map(); for (const k of K) k.q.forEach((p, i) => { const v = k.q[Math.max(0, i - 1)], rad = k.r0 + (k.r1 - k.r0) * i / k.q.length; for (const e of [misch(v, p, .5), p]) { const f = fach(...e); if (!karte.has(f)) karte.set(f, []); karte.get(f).push([e[0], e[1], e[2], rad]); } }); }
  function aderNah(p) { let m = 9; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++) { const l = karte.get(fach(p[0] + a * ZELLE, p[1] + b * ZELLE, p[2] + c * ZELLE)); if (l) for (const q of l) m = Math.min(m, Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) / (q[3] + .006)); } return .42 + .58 * stufe(1, 2.7, m); }

  const F = {   // Farben: [dunkel, hell] je Teil
    lk: ['#74101a', '#d8402f'], lk2: ['#8c1f1c', '#ee7450'], rk: ['#2c3f82', '#7f9fea'], rk2: ['#4c3a72', '#a98cc4'], rk3: ['#7a2c48', '#cf7286'],
    la: ['#8c2222', '#f0705a'], ra: ['#2c4286', '#86a6ee'], ra2: ['#4f3d74', '#ab93c6'], fett: ['#dc9c66', '#fff0d2'],
    rot: ['#a81c1c', '#ff6a50'], blau: ['#2c4a9e', '#8db2ff'],
  };
  for (const k in F) F[k] = F[k].map(rgb);
  const TEILE = ['', 'lk', 'rk', 'ra', 'la', 'aorta', 'lunge', 'oben', 'unten', 'vene', 'kranz'];   // Nummer = Kennzahl im Zeichenprogramm
  const NR = Object.fromEntries(TEILE.map((t, i) => [t, i]));

  function haut(p, N) {   // Teil, Farbe, Strichrichtung und Zeichenfolge an einer Stelle der Oberfläche
    form(...p); const d = { ...D }, kammer = d.v < d.a, w = faser(p, N);
    const teil = kammer ? (d.lk < d.rk ? 'lk' : 'rk') : (d.la < d.ra ? 'la' : 'ra');
    const tief = klemm(form(p[0] + N[0] * .07, p[1] + N[1] * .07, p[2] + N[2] * .07) / .07, 0, 1), schatten = .35 + .65 * tief * tief;
    let t = w.t, hell, folge, eigen;
    if (kammer) {
      const nr = Math.round(w.psi / 6.28318 * FADEN), grob = buendel(w.psi, 30, w.s * 2.2), fein = wuerfel(((nr % FADEN) + FADEN) % FADEN, 3, 5); eigen = wuerfel(((nr % FADEN) + FADEN) % FADEN, 8, 1); hell = klemm(.06 + .55 * grob + .55 * fein);
      folge = klemm((1 - w.s) * .82 + (w.phi + 3.1416) / 6.2832 * .18);
    } else {
      const [m, ax] = VORHOF[teil], q = minus(p, m), wl = p[0] * 9 + p[2] * 7; t = kreuz(ax, N); t = norm(plus(t, ax, -.02 * Math.cos(wl) * (9 * t[0] + 7 * t[2]))); t = norm(plus(t, N, -punkt(t, N)));
      const nr = Math.round((punkt(q, ax) + .02 * Math.sin(wl)) / ABSTAND); eigen = wuerfel(nr, 4, 2); hell = klemm(.08 + .5 * wuerfel(nr, 1, 7) + .6 * rauschen(nr * .33, q[0] * 4 + 5, q[2] * 4 + 5));
      folge = klemm((p[1] + .35) / .85);
    }
    const zweit = eigen;
    let f = F[teil]; if (teil === 'lk' && zweit > .58) f = F.lk2; if (teil === 'rk' && zweit > .62) f = zweit > .9 ? F.rk3 : F.rk2; if (teil === 'ra' && zweit > .58) f = F.ra2;
    let c = misch(f[0], f[1], hell);
    // Fett in den Furchen, unregelmäßig wie bei echten Herzen
    const kl = rauschen(p[0] * 11 + 20, p[1] * 11 + 20, p[2] * 11 + 20), ivf = kammer ? 1 - stufe(.03, .075 + .09 * kl, Math.abs(d.lk - d.rk)) : 0, avf = 1 - (kammer ? stufe(.03, .065 + .08 * kl, d.a - d.v) : stufe(.012, .034, d.v - d.a));
    const fett = klemm(Math.max(ivf * .9, avf)) * stufe(.22, .5, kl + .18);
    if (fett > 0) { const g = rauschen(p[0] * 42, p[1] * 42, p[2] * 42); c = misch(c, misch(F.fett[0], F.fett[1], .25 + .75 * g), fett * .88); if (fett > .5) t = norm(plus(kreuz(N, t), t, g * 3 - 1.5)); }
    return { teil, t, c: mal(c, (schatten + (.95 - schatten) * fett * .85) * aderNah(p)), fett, folge };
  }

  // ---------- Gefäße ----------
  function kurve(pts, n) { const a = [], m = pts.length - 1; for (let i = 0; i <= n; i++) { const t = i / n * m, j = Math.min(m - 1, Math.floor(t)), f = t - j, g = (q) => pts[klemm(q, 0, m)], [p0, p1, p2, p3] = [g(j - 1), g(j), g(j + 1), g(j + 2)]; a.push(p1.map((_, d) => .5 * (2 * p1[d] + (p2[d] - p0[d]) * f + (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * f * f + (3 * p1[d] - p0[d] - 3 * p2[d] + p3[d]) * f * f * f))); } return a; }   // vierter Wert = Radius
  function rahmen(q) { const R = []; let u = null; for (let i = 0; i < q.length; i++) { const t = norm(minus(q[Math.min(q.length - 1, i + 1)], q[Math.max(0, i - 1)])); if (!u) u = Math.abs(t[2]) > .8 ? [1, 0, 0] : [0, 0, 1]; u = norm(plus(u, t, -punkt(u, t))); R.push([t, u, kreuz(t, u)]); } return R; }
  // Pfade laufen in Richtung des Blutes; offen: an welchem Ende man in die Ader hineinsieht (0 Anfang, 1 Ende)
  const ADERN = [
    { teil: 'aorta', f: 'rot', offen: [1], ab: 0, pfad: [[.0, .10, .0, .12], [-.045, -.10, .03, .125], [-.085, -.30, .04, .108], [-.075, -.50, .0, .104], [.0, -.665, -.09, .10], [.13, -.70, -.22, .094], [.235, -.60, -.345, .086], [.265, -.40, -.415, .08], [.26, -.1, -.485, .076], [.24, .2, -.53, .073], [.22, .45, -.545, .071]] },
    { teil: 'aorta', f: 'rot', offen: [1], ab: .45, pfad: [[-.045, -.66, -.07, .052], [-.085, -.78, -.055, .050], [-.14, -.95, -.04, .048]] },
    { teil: 'aorta', f: 'rot', offen: [1], ab: .52, pfad: [[.05, -.71, -.14, .040], [.055, -.82, -.135, .037], [.05, -.98, -.12, .035]] },
    { teil: 'aorta', f: 'rot', offen: [1], ab: .6, pfad: [[.135, -.71, -.22, .044], [.165, -.82, -.22, .041], [.235, -.95, -.20, .039]] },
    { teil: 'lunge', f: 'blau', offen: [1], ab: 0, pfad: [[.06, .0, .17, .12], [.085, -.14, .165, .125], [.115, -.29, .10, .112], [.15, -.395, -.03, .104], [.27, -.435, -.16, .086], [.42, -.42, -.24, .074], [.58, -.375, -.28, .066]] },
    { teil: 'lunge', f: 'blau', offen: [1], ab: .5, pfad: [[.13, -.39, -.04, .085], [.06, -.40, -.15, .084], [-.12, -.385, -.20, .078], [-.36, -.35, -.215, .072], [-.60, -.31, -.22, .064]] },
    { teil: 'oben', f: 'blau', offen: [0], ab: 0, pfad: [[-.315, -.80, -.02, .082], [-.325, -.62, -.02, .080], [-.335, -.40, -.03, .083], [-.365, -.18, -.05, .092], [-.38, .0, -.07, .10]] },
    { teil: 'unten', f: 'blau', offen: [0], ab: 0, pfad: [[-.30, .76, -.20, .086], [-.315, .62, -.20, .086], [-.34, .46, -.17, .092], [-.37, .30, -.13, .10]] },
    { teil: 'vene', f: 'rot', offen: [0], ab: 0, pfad: [[-.60, -.12, -.40, .052], [-.44, -.10, -.42, .055], [-.18, -.08, -.42, .075]] },
    { teil: 'vene', f: 'rot', offen: [0], ab: 0, pfad: [[-.575, .07, -.42, .048], [-.42, .05, -.44, .052], [-.16, .0, -.42, .07]] },
    { teil: 'vene', f: 'rot', offen: [0], ab: 0, pfad: [[.60, -.17, -.40, .052], [.48, -.14, -.41, .056], [.28, -.09, -.40, .08]] },
    { teil: 'vene', f: 'rot', offen: [0], ab: 0, pfad: [[.59, .02, -.40, .048], [.47, .02, -.42, .052], [.26, -.02, -.41, .07]] },
  ];
  // Weg des Blutes durch die Kammern
  const INNEN = [
    { f: 'blau', teil: 'rk', pfad: [[-.385, -.02, -.07], [-.36, .14, -.02], [-.22, .30, .10], [-.02, .46, .18], [.08, .50, .20], [.06, .36, .22], [.04, .16, .20], [.06, -.02, .17]] },
    { f: 'rot', teil: 'lk', pfad: [[.06, -.06, -.40], [.14, .08, -.28], [.26, .34, -.08], [.36, .60, .06], [.30, .58, .05], [.17, .34, -.02], [.06, .16, .0], [.0, .04, .0]] },
  ];

  // Herzkranzgefäße: Hauptäste in den Furchen, Zweige wachsen über den Muskel
  function furche(p, h) { for (let i = 0; i < 7; i++) { const g0 = gefaelle(h, p), n = norm(gefaelle(form, p)), g = plus(g0, n, -punkt(g0, n)), q = punkt(g, g); if (q > 1e-4) p = plus(p, g, -klemm(h(...p) / q, -.05, .05) * .8); p = auflegen(p, 0, 2); } return p; }
  const IV = (x, y, z) => { form(x, y, z); return D.lk - D.rk; }, AVr = (x, y, z) => { form(x, y, z); return D.v - D.ra; }, AVl = (x, y, z) => { form(x, y, z); return D.v - D.la; };
  function kranz() {
    const aus = [], ast = (q, r0, r1, f, ab, bis) => aus.push({ q, r0, r1, f, ab, bis });
    const linie = (pts, h, n, seit = 0) => { let q = kurve(pts, n).map((p) => furche(p, h)); if (seit) q = q.map((p, i) => { const t = norm(minus(q[Math.min(n, i + 1)], q[Math.max(0, i - 1)])), N = norm(gefaelle(form, p)); return auflegen(plus(p, kreuz(N, t), seit)); }); for (let k = 0; k < 2; k++) q = q.map((p, i) => i && i < n ? mal(plus(plus(q[i - 1], q[i + 1]), p, 2), .25) : p); return q.map((p) => auflegen(p, .006, 2)); };
    function zweig(p, r, laenge, w, f, ab, tiefe) {   // läuft auf der Oberfläche weiter und gabelt sich
      const q = [p], n = Math.round(laenge / .024); let d = w, b = zufall() * 6;
      for (let i = 0; i < n; i++) { const N = norm(gefaelle(form, p)); d = norm(plus(d, N, -punkt(d, N))); const s = kreuz(N, d); b += .42; d = norm(plus(plus(d, s, Math.sin(b) * .12), plus(ACHSE, N, -punkt(ACHSE, N)), .10)); const alt = p; p = auflegen(plus(p, d, .024), .005, 2); form(...p); if (D.v > D.a - .01 || lang(minus(p, alt)) > .06) break; q.push(p);
        if (tiefe && i > 2 && i % 6 === 4 && i < n - 4) { const v = (i % 12 === 4 ? -1 : 1) * (.55 + zufall() * .3); zweig(p, r * .66, laenge * .62 * (1 - i / n * .6), norm(plus(d, s, v)), f, ab + .12 + i / n * .2, tiefe - 1); } }
      if (q.length > 4) ast(q, r, r * .42, f, ab, Math.min(1, ab + .35));
    }
    const lad = linie([[.215, -.10, .22], [.23, .05, .28], [.25, .22, .30], [.28, .42, .30], [.32, .60, .27], [.36, .76, .23], [.41, .86, .15]], IV, 26);
    const rca = linie([[-.06, -.06, .27], [-.17, .08, .30], [-.27, .22, .25], [-.36, .37, .12], [-.36, .46, -.02], [-.24, .48, -.18], [-.08, .42, -.33]], AVr, 30);
    const cx = linie([[.225, -.07, .21], [.33, .10, .17], [.44, .13, .0], [.45, .16, -.20], [.34, .20, -.38], [.18, .22, -.46]], AVl, 24);
    const pda = linie([[-.05, .42, -.34], [.04, .54, -.30], [.14, .66, -.20], [.25, .78, -.08]], IV, 18);
    ast(lad, .017, .008, 'rot', 0, .55); ast(rca, .0175, .011, 'rot', 0, .6); ast(cx, .015, .009, 'rot', .05, .6); ast(pda, .010, .005, 'rot', .6, .9);
    const gcv = linie([[.25, -.02, .28], [.25, .22, .30], [.28, .42, .30], [.32, .60, .27], [.35, .72, .24]], IV, 20, -.034).reverse(), cs = linie([[.36, .10, .16], [.44, .13, .0], [.45, .16, -.20], [.34, .20, -.38], [.12, .24, -.46], [-.08, .30, -.42]], AVl, 24, .03);
    const mcv = linie([[-.02, .46, -.34], [.06, .56, -.29], [.16, .68, -.18], [.24, .77, -.08]], IV, 16, .032).reverse();
    ast(gcv, .007, .013, 'blau', .2, .7); ast(cs, .013, .022, 'blau', .5, 1); ast(mcv, .006, .012, 'blau', .5, 1);
    const R = (q, i) => norm(minus(q[Math.min(q.length - 1, i + 1)], q[i - 1])), seit = (q, i) => kreuz(norm(gefaelle(form, q[i])), R(q, i));
    for (const [i, l] of [[4, .50], [9, .40], [15, .26]]) zweig(lad[i], .0105, l, norm(plus(R(lad, i), seit(lad, i), seit(lad, i)[0] > 0 ? 1.0 : -1.0)), 'rot', i / 26 * .55, 1);
    for (const [i, l] of [[7, .22], [13, .20]]) zweig(lad[i], .0065, l, norm(plus(R(lad, i), seit(lad, i), seit(lad, i)[0] > 0 ? -1.3 : 1.3)), 'rot', i / 26 * .55, 0);
    for (const [i, l] of [[4, .24], [8, .30], [13, .52], [17, .3]]) zweig(rca[i], .0085, l, norm([.8, .55, .1]), 'rot', i / 30 * .6, 2);
    for (const [i, l] of [[9, .52], [14, .46], [18, .38]]) zweig(cx[i], .0095, l, norm([.0, 1, -.1]), 'rot', .05 + i / 24 * .5, 2);
    for (const i of [5, 10]) for (const v of [-1, 1]) zweig(pda[i], .006, .24, norm(plus(R(pda, i), seit(pda, i), v * 1.2)), 'rot', .7, 1);
    for (const [i, l] of [[6, .26], [12, .28]]) zweig(gcv[i], .006, l, norm(plus(R(gcv, i), seit(gcv, i), i % 4 ? 1 : -1)), 'blau', .4, 0);
    for (const [i, l] of [[9, .34], [14, .34]]) zweig(cs[i], .007, l, norm([-.1, 1, .1]), 'blau', .5, 1);
    return aus;
  }

  // ---------- Alles einmal ausrechnen: Punkte je Teil und ein gemeinsames Netz ----------
  const okt = (n) => { const s = Math.abs(n[0]) + Math.abs(n[1]) + Math.abs(n[2]), x = n[0] / s, y = n[1] / s; return n[2] >= 0 ? [x, y] : [(1 - Math.abs(y)) * (x >= 0 ? 1 : -1), (1 - Math.abs(x)) * (y >= 0 ? 1 : -1)]; };
  const winkel = (N, t) => { const r = Math.abs(N[2]) < .9 ? [0, 0, 1] : [1, 0, 0], U = norm(kreuz(r, N)), V = kreuz(N, U); return Math.atan2(punkt(t, V), punkt(t, U)); };
  let modell = null, werk = null;
  function bauen() { if (!modell) { werk = werk || rechnen(); while (!werk.next().done); } return modell; }
  function vorrechnen() { if (modell) return; werk = werk || rechnen(); const ende = performance.now() + 7; let f; do f = werk.next().done; while (!f && performance.now() < ende); if (!f) setTimeout(vorrechnen, 24); }
  function* rechnen() {
    saat = 7; const netz = netzen(); yield; const K = kranz(); kartieren(K); yield; const P = Object.fromEntries(TEILE.slice(1).map((t) => [t, []])), M = [], I = [];
    // je Punkt: x y z, gepackte Normale + Strichwinkel, Farbe, Deckkraft, Größe, Zeichenfolge
    const dazu = (teil, p, N, t, c, g, folge, a = 1) => P[teil].push([p[0], p[1], p[2], ...okt(N), winkel(N, t), c[0], c[1], c[2], a, g, folge]);
    const ecke = (p, N, c, teil, folge) => { M.push(p[0], p[1], p[2], N[0], N[1], N[2], c[0], c[1], c[2], NR[teil], folge); return M.length / 11 - 1; };
    const ecken = []; for (const p of netz.P) { const N = norm(gefaelle(form, p)), h = haut(p, N); ecken.push(ecke(p, N, h.c, h.teil, h.folge)); if (ecken.length % 150 === 0) yield; }
    let rest = 0, runde = 0; const DICHT = 4650;
    for (const [a, b, c] of netz.T) {
      if (++runde % 100 === 0) yield; I.push(ecken[a], ecken[b], ecken[c]); const A = netz.P[a], u = minus(netz.P[b], A), v = minus(netz.P[c], A); rest += lang(kreuz(u, v)) / 2 * DICHT;
      while (rest > 0) { rest--; let x = zufall(), y = zufall(); if (x + y > 1) { x = 1 - x; y = 1 - y; } const p = faden(plus(plus(A, u, x), v, y)), N = norm(gefaelle(form, p)), h = haut(p, N); dazu(h.teil, p, N, h.t, h.c, h.fett > .5 ? 4.4 : 7 + zufall() * 2.4, h.folge); }
    }
    for (const r of ADERN) {
      yield; const n = 44, q = kurve(r.pfad, n), R = rahmen(q), S = 14, f = F[r.f]; r.q = q; let l = 0; const bogen = [0]; for (let i = 1; i <= n; i++) bogen.push(l += lang(minus(q[i], q[i - 1])));
      const folge = (t) => r.ab + (1 - r.ab) * (r.offen[0] === 0 ? t : t), start = M.length / 11;
      const ring = (i, w) => plus(mal(R[i][1], Math.cos(w)), R[i][2], Math.sin(w));
      for (let i = 0; i <= n; i += 2) for (let k = 0; k < S; k++) { const N = ring(i, k / S * 6.28318); ecke(plus(q[i], N, q[i][3]), N, misch(f[0], f[1], .4), r.teil, folge(i / n)); }
      for (let i = 0; i < n / 2; i++) for (let k = 0; k < S; k++) { const a = start + i * S + k, b = start + i * S + (k + 1) % S; I.push(a, b, a + S, b, b + S, a + S); }
      for (const e of r.offen) {   // Öffnung: heller Rand, dunkles Inneres
        const i = e ? n : 0, T = mal(R[i][0], e ? 1 : -1), rad = q[i][3], m = ecke(plus(q[i], T, -rad * .7), T, mal(f[0], .16), r.teil, folge(e)), k0 = M.length / 11;
        for (let k = 0; k < S; k++) ecke(plus(q[i], ring(i, k / S * 6.28318), rad * .93), T, mal(f[0], .4), r.teil, folge(e)); for (let k = 0; k < S; k++) I.push(m, k0 + k, k0 + (k + 1) % S);
        for (let k = 0; k < rad * 2600; k++) { const w = zufall() * 6.28318, N = ring(i, w), rund = norm(kreuz(T, N)); dazu(r.teil, plus(plus(q[i], N, rad * (.9 + .12 * zufall())), T, .004), norm(plus(T, N, .5)), rund, misch(f[1], [1, .95, .9], .35), 4.2, folge(e)); }
      }
      const anzahl = l * 6.28318 * .085 * 3500;
      for (let k = 0; k < anzahl; k++) {
        const b = (k + zufall()) / anzahl * l; let i = 0; while (i < n - 1 && bogen[i + 1] < b) i++; const u = (b - bogen[i]) / (bogen[i + 1] - bogen[i] || 1), rad = q[i][3] + (q[i + 1][3] - q[i][3]) * u, zahl = Math.round(r.pfad[1][3] * 6.28318 / .0165), fa = (zufall() * zahl) | 0, w = fa / zahl * 6.28318 + b * 1.5, N = norm(misch(ring(i, w), ring(i + 1, w), u)); if (zufall() > rad / .085) continue;
        const p = plus(misch(q[i], q[i + 1], u), N, rad); if (form(...p) < .002) continue;
        const naehe = klemm(form(...p) / .06), st = wuerfel(fa, ADERN.indexOf(r), 9), c = misch(f[0], f[1], klemm(.34 + .34 * st + .34 * rauschen(b * 9, fa * .4, r.ab * 9 + 4)));
        dazu(r.teil, p, N, norm(plus(R[i][0], kreuz(R[i][0], N), 1.5 * rad)), mal(c, .5 + .5 * naehe), 7.4, folge(b / l));
      }
    }
    for (const r of K) { const R = rahmen(r.q), n = r.q.length - 1, f = r.f === 'rot' ? [rgb('#cf2a1c'), rgb('#ff7d5a')] : [rgb('#2a49b4'), rgb('#86a8ff')];
      for (let i = 0; i < n; i++) { const t = i / n, rad = r.r0 + (r.r1 - r.r0) * t, O = norm(gefaelle(form, r.q[i])), S = kreuz(R[i][0], O), m = Math.max(3, lang(minus(r.q[i + 1], r.q[i])) * 205 * (1 + rad * 80)); for (let k = 0; k < m; k++) { const u = zufall(), w = (zufall() - .5) * 2.5, N = norm(plus(mal(O, Math.cos(w)), S, Math.sin(w))); dazu('kranz', plus(misch(r.q[i], r.q[i + 1], u), N, rad), N, R[i][0], misch(f[0], f[1], klemm(Math.cos(w) * .9 + .12)), 5 + rad * 120, r.ab + (r.bis - r.ab) * (t + u / n)); } } }
    for (const k in P) for (let i = P[k].length - 1; i > 0; i--) { const j = (zufall() * (i + 1)) | 0; [P[k][i], P[k][j]] = [P[k][j], P[k][i]]; }   // gemischt, damit eine Teilmenge gleichmäßig bleibt
    modell = { P, M: new Float32Array(M), I: new Uint16Array(I) };
  }

  // ---------- Eigenes Zeichenprogramm ----------
  const v3 = (a) => `vec3(${a.map((x) => x.toFixed(5)).join(',')})`;
  const SCHLAG = `
  uniform vec4 uSchlag; uniform float uMass;   // Vorhöfe, Kammern, Takt 0..1, Stärke
  const vec3 BAS = ${v3(BASIS)}, ACH = ${v3(ACHSE)}; const float ALEN = ${ALEN.toFixed(5)};
  vec3 schlag(vec3 q){
    vec3 d = q - BAS; float h = dot(d, ACH), s = h / ALEN; vec3 r = d - ACH * h;
    float w = smoothstep(-.10, .30, s), K = uSchlag.y, A = uSchlag.x;
    float tw = K * .20 * (s - .30) * w, c = cos(tw), si = sin(tw);
    r = r * c + cross(ACH, r) * si;                                     // auswringen
    r *= 1. - K * .13 * w + A * .025 * w;                              // enger werden, vorher gefüllt
    float nah = s > 0. ? 1. - s : 1. - smoothstep(0., .75, -s);
    h += K * .072 * nah;                                                // Herzbasis rückt zur Spitze
    q = BAS + ACH * h + r;
    vec3 a = q - vec3(-.39,.06,-.04), b = q - vec3(.12,-.05,-.36);
    q -= a * (A * .23 - K * .05) * exp(-dot(a,a) / .07) + b * (A * .21 - K * .05) * exp(-dot(b,b) / .08);
    return q;
  }
  float welle(vec3 q){ float t = fract(uSchlag.z - length(q - BAS) * .13 + 1.); t = (t - .27) / .075; return exp(-t * t) * uSchlag.w; }`;
  const VS = `#version 300 es
  precision highp float;
  layout(location=0) in vec3 aA; layout(location=1) in vec4 aB; layout(location=2) in vec3 aN;
  layout(location=3) in vec4 aCa; layout(location=4) in vec4 aCb; layout(location=5) in vec4 aT; layout(location=6) in vec3 aM;
  uniform vec2 uRes; uniform vec2 uMitte; uniform float uZeit, uDpr, uPuls, uFokus, uFokusMix, uHalo, uZoom, uWirbel, uKern, uRuhe, uVorn;
  uniform mat3 uR; uniform vec3 uFinger; uniform vec2 uFluss;
  out vec4 vC; out vec3 vG; out vec3 vS;
  ${SCHLAG}
  vec3 okt(vec2 e){ vec3 v = vec3(e, 1. - abs(e.x) - abs(e.y)); if (v.z < 0.) v.xy = (1. - abs(v.yx)) * vec2(v.x >= 0. ? 1. : -1., v.y >= 0. ? 1. : -1.); return normalize(v); }
  void main(){
    float t = clamp((uZeit - aT.x) / aT.y, 0., 1.), e = t < .5 ? 4.*t*t*t : 1. - pow(-2.*t+2., 3.) / 2.;
    float spin = aB.w, seed = aM.x, hell = 1., vor = 0., streck = -1.;
    float nr = spin > .9 && spin < 1.5 ? floor((spin - 1.) * 32. + .5) : 0.;
    bool ziel = uFokus > .5 && abs(aM.y - uFokus) < .5;
    float frei = aM.y < .5 ? 1. : 0., fok = uFokus > .5 && aM.y < 9000. && aM.y > .5 ? (ziel ? 1. : 1. - uFokusMix) : 1.;
    vec4 c = mix(aCa, aCb, e); vec3 B = aB.xyz, p, glanz = vec3(0.); vec2 ri = vec2(1., 0.); float a = 1., g = mix(aT.z, aT.w, e);
    if (aM.z > 0.) {                                                    // Blut
      bool innen = nr > 12.5; float takt = nr < 11.5 ? uFluss.x : uFluss.y, f = fract(takt * aM.z + seed);
      vec3 q = mix(aA, B, f) / uMass, q2 = mix(aA, B, f + .05) / uMass; q = schlag(q); q2 = schlag(q2);
      p = uR * (q * uMass) * uZoom; vec3 w = uR * (q2 * uMass) * uZoom - p; ri = length(w.xy) > .001 ? normalize(w.xy) : ri;
      a = t * (aN.x > 1.5 ? 1. - f : aN.x > .5 ? f : 1.) * mix(.3, 1., fok); vor = innen ? 900. : aN.y * uZoom + 6.; streck = 104.6;
      c = aCb; a *= innen ? .34 : .62; glanz = c.rgb * a * .30; g *= uZoom;
    } else if (nr > .5) {                                               // Oberfläche
      vec3 N = okt(aN.xy), r0 = abs(N.z) < .9 ? vec3(0.,0.,1.) : vec3(1.,0.,0.), U = normalize(cross(r0, N)), T = U * cos(aN.z) + cross(N, U) * sin(aN.z);
      vec3 q = B / uMass; float wv = nr > 4.5 && nr < 6.5 ? welle(q) : 0.;
      q = schlag(q) + N * wv * .013; B = uR * (q * uMass) * uZoom; N = uR * N; T = uR * T;
      vec3 l = normalize(vec3(-.50, -.58, .64)), h = normalize(l + vec3(0., 0., 1.));
      float d = clamp(dot(N, l) * .78 + .22, 0., 1.), th = dot(T, h), seide = pow(max(0., 1. - th * th), 26.) * smoothstep(.15, .75, dot(N, h));
      float nass = pow(max(0., dot(N, h)), 70.), kante = pow(1. - clamp(N.z, 0., 1.), 2.6), kalt = max(0., dot(N, normalize(vec3(.86, -.12, -.35))));
      float glut = nr < 2.5 ? uSchlag.y : nr < 4.5 ? uSchlag.x : wv;
      float licht = (.15 + 1.02 * d) * (1. + .22 * glut) * mix(1., .62, smoothstep(40., -190., B.z));
      vec3 C = c.rgb * licht + c.rgb * c.rgb * d * .25;
      glanz = (vec3(1., .80, .68) * (seide * .20 + nass * .55) * (.4 + c.rgb) + vec3(.42, .56, .95) * kante * kalt * .62) ;
      float dim = mix(.17, 1., fok); C *= dim * (ziel ? 1. + .22 * uFokusMix : 1.); glanz *= dim;
      c.rgb = mix(aCb.rgb * .9, C, e); glanz *= e; hell = mix(.75, smoothstep(-.04, .22, N.z), e); g *= uZoom * mix(.36, 1., e * clamp(length(T.xy) * 1.15, 0., 1.));
      streck = mix(1., nr > 9.5 ? 3.3 : 4.2, clamp(length(T.xy), 0., 1.) * e); ri = length(T.xy) > .01 ? normalize(T.xy) : ri;
      ri = normalize(mix(vec2(1., 0.), ri, max(e, .01))); vor = nr > 9.5 ? 7. : 4.;
    } else if (spin > 1.7) {                                            // Hilfslinie: von der Schrift zur Ader
      vec3 q = uR * (schlag(B / uMass) * uMass) * uZoom; float k = 1000. / (1000. - q.z); B = vec3(mix(aN.xy, q.xy * k, aN.z), 0.); hell = uVorn * mix(.25, 1., fok); vor = 900.;
    } else if (spin > .5) {
      B = uR * B * uZoom; if (spin > 1.5) { B += vec3(aN.xy, 30.); vor = 900.; }
      else if (dot(aN, aN) > .1) { float nz = (uR * aN).z; hell *= mix(.07, 1., smoothstep(-.15, .6, nz)) + .45 * pow(1. - abs(nz), 3.); }
    } else if (frei < .5) { vor = 900.; if (spin > .1) hell = uVorn; else hell = mix(.3, 1., fok); }
    if (aM.z <= 0.) {
      p = mix(aA, B, e); float bogen = sin(3.14159 * e), w = seed * 6.28318 + uZeit * .6;
      p.xy += bogen * uWirbel * vec2(cos(w + p.y * .012), sin(w * 1.3 + p.x * .012)) * (.35 + fract(seed * 13.7));
      p.z += bogen * 140. * (fract(seed * 7.3) - .3);
    }
    p.xy += vec2(sin(uZeit * .23 + seed * 40.), cos(uZeit * .19 + seed * 71.)) * mix(nr > .5 ? 0. : .12, 26., frei);
    if (uFinger.z > 0.) { vec2 d = p.xy - uFinger.xy; float l = length(d) + .01; p.xy += d / l * 34. * uFinger.z * exp(-l*l/1600.) * mix(.25, 1., frei); }
    float persp = 1000. / (1000. - p.z); vec2 s = (uMitte + p.xy * persp) / uRes * 2. - 1.;
    gl_Position = vec4(s.x, -s.y, clamp(-(p.z + vor) / 800., -.98, .98), 1.);
    float funkeln = frei > .5 ? (.6 + .4 * sin(uZeit * (1. + seed * 2.) + seed * 90.)) * uRuhe : 1.;
    if (uHalo > 0. && aM.z <= 0.) gl_Position = vec4(3., 3., 3., 1.);   // nur Blut leuchtet nach
    gl_PointSize = max(1., (uHalo > 0. ? 4.2 * uHalo : g) * persp * uDpr);
    vC = vec4(c.rgb, c.a * a * hell * funkeln); vG = glanz * hell; vS = vec3(ri, streck);
    if (vC.a < .004) gl_Position = vec4(3., 3., 3., 1.);
  }`;
  const FS = `#version 300 es
  precision highp float;
  in vec4 vC; in vec3 vG; in vec3 vS; out vec4 o; uniform float uForm, uHalo, uAdd;
  void main(){
    vec2 q = gl_PointCoord * 2. - 1.; float d, a;
    if (uHalo > 0.) { d = dot(q, q); a = pow(max(0., 1. - d), 2.) * .085 * vC.a; o = vec4(vC.rgb * a, 0.); return; }
    if (vS.z < 0.) { d = dot(q, q); if (d > 1.) discard; a = min(1., 1.35 - d); }
    else if (vS.z > 100.) { vec2 u = vec2(dot(q, vS.xy), dot(q, vec2(-vS.y, vS.x)) * (vS.z - 100.)); u.y /= .35 + .65 * smoothstep(-1., .6, u.x); d = dot(u, u); if (d > 1.) discard; a = smoothstep(1., .3, d) * smoothstep(-1., .7, u.x); }   // Blut: Kopf hell, Schweif läuft aus
    else { vec2 u = vec2(dot(q, vS.xy), dot(q, vec2(-vS.y, vS.x)) * vS.z); d = dot(u, u); if (d > 1.) discard; a = smoothstep(1., .35, d); }
    float k = a * min(vC.a, 1.); o = vec4(vC.rgb * k + vG * a, k);
  }`;
  const NVS = `#version 300 es
  precision highp float;
  layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec3 aC; layout(location=3) in vec2 aX;
  uniform vec2 uRes, uMitte; uniform mat3 uR; uniform float uZoom, uZeit, uFokusMix, uZiel; uniform vec2 uAb[11];
  out vec3 vC; out float vA;
  ${SCHLAG}
  void main(){
    int nr = int(aX.x + .5); float wv = nr == 5 || nr == 6 ? welle(aP) : 0.;
    vec3 p = uR * ((schlag(aP) + aN * (wv * .013 - .007)) * uMass) * uZoom, N = uR * aN; float persp = 1000. / (1000. - p.z);
    vec2 s = (uMitte + p.xy * persp) / uRes * 2. - 1.; gl_Position = vec4(s.x, -s.y, clamp(-p.z / 800., -.98, .98), 1.);
    float d = clamp(dot(N, normalize(vec3(-.50, -.58, .64))) * .75 + .25, 0., 1.);
    vC = aC * (.15 + .72 * d) * mix(1., .62, smoothstep(40., -190., p.z)) * (uZiel > .5 ? (abs(uZiel - aX.x) < .5 ? 1. + .2 * uFokusMix : mix(1., .17, uFokusMix)) : 1.);
    vA = clamp((uZeit - uAb[nr].x - uAb[nr].y * aX.y - .75) / .45, 0., 1.);
  }`;
  const NFS = `#version 300 es
  precision highp float;
  in vec3 vC; in float vA; out vec4 o; uniform float uTiefe;
  void main(){ if (vA < (uTiefe > .5 ? .6 : .01)) discard; o = vec4(vC * vA, vA); }`;

  let grafik = null;
  function gpu(s) {
    if (grafik && grafik.gl === s.gl) return grafik;
    const gl = s.gl, m = bauen();
    const programm = (v, f) => { const p = gl.createProgram(); for (const [t, q] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, q); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const u = {}; for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) - 1; i >= 0; i--) { const n = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[n] = gl.getUniformLocation(p, n); } return { p, u }; };
    const teilchen = programm(VS, FS), netz = programm(NVS, NFS), vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, m.M, gl.STATIC_DRAW);
    [[0, 3, 0], [1, 3, 12], [2, 3, 24], [3, 2, 36]].forEach(([o, n, ab]) => { gl.enableVertexAttribArray(o); gl.vertexAttribPointer(o, n, gl.FLOAT, false, 44, ab); });
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.I, gl.STATIC_DRAW); gl.bindVertexArray(null);
    return (grafik = { gl, teilchen, netz, vao, n: m.I.length, alt: { p: s.p, u: s.u } });
  }

  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches, TAKT = 1.05;
  // Hängt das Herzprogramm ein, bis der Zeichner geleert wird (dann liegt in z.treffer eine neue Liste)
  function einhaengen(z) {
    const s = z.s, G = gpu(s), gl = s.gl, meine = z.treffer, h = { ab: new Float32Array(22).fill(1e6), ids: {}, schlagAb: 1e9, mass: z.mass }, orig = Schwarm.prototype.bild;
    s.p = G.teilchen.p; s.u = G.teilchen.u; s.pulsAn = false; s.herz = h;
    s.bild = function (dt) {
      if (z.treffer !== meine) { s.p = G.alt.p; s.u = G.alt.u; delete s.bild; s.herz = null; return orig.call(s, dt); }
      const jetzt = s.zeit + dt, an = klemm((jetzt - h.schlagAb) / 1.2), T = Math.max(0, jetzt - Math.min(h.schlagAb, jetzt)) * TAKT, x = T % 1, ruhe = still();
      const A = ruhe ? 0 : an * Math.exp(-(((x - .09) / .06) ** 2)), K = ruhe ? 0 : an * stufe(.17, .31, x) * (1 - stufe(.42, .64, x)), w = [A, K, x, ruhe ? 0 : an];
      s.zeit = jetzt; s.matrix(); s.zeit -= dt;
      const netz = (tiefe) => {
        const u = G.netz.u; gl.useProgram(G.netz.p); gl.bindVertexArray(G.vao);
        gl.uniform2f(u.uRes, s.W, s.H); gl.uniform2f(u.uMitte, s.mitte[0], s.mitte[1]); gl.uniformMatrix3fv(u.uR, false, s.R); gl.uniform1f(u.uZoom, s.zoom); gl.uniform1f(u.uZeit, jetzt); gl.uniform1f(u.uMass, h.mass);
        gl.uniform4f(u.uSchlag, ...w); gl.uniform1f(u.uFokusMix, s.fokusMix); gl.uniform1f(u.uZiel, s.fokus || s.fokusMix > .02 ? h.nr[s.fokus || s.letzter] || 0 : 0); gl.uniform2fv(u.uAb, h.ab); gl.uniform1f(u.uTiefe, tiefe);
        gl.drawElements(gl.TRIANGLES, G.n, gl.UNSIGNED_SHORT, 0);
      };
      gl.viewport(0, 0, s.c.width, s.c.height); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.colorMask(false, false, false, false); gl.disable(gl.BLEND); netz(1); gl.colorMask(true, true, true, true); gl.depthMask(false);
      const u = G.teilchen.u, vorn = stufe(.72, .85, s.R[0]) * stufe(.78, .90, s.R[4]) * (s.zoom > 1.12 || s.zoom < .9 ? 0 : 1); h.vorn = (h.vorn || 0) + (vorn - (h.vorn || 0)) * Math.min(1, dt * 8);
      gl.useProgram(s.p); gl.uniform4f(u.uSchlag, ...w); gl.uniform1f(u.uMass, h.mass); gl.uniform1f(u.uVorn, h.vorn);
      gl.uniform2f(u.uFluss, Math.floor(T) + x * .25 + .75 * stufe(.2, .56, x), Math.floor(T) + x * .45 + .55 * stufe(.42, 1, x));
      orig.call(s, dt);
      gl.blendFunc(gl.ONE_MINUS_DST_ALPHA, gl.ONE); netz(0);             // dunkler Muskelgrund hinter den Strichen
      gl.disable(gl.DEPTH_TEST); gl.depthMask(true); gl.bindVertexArray(null);
    };
    h.nr = {}; return h;
  }

  // ---------- Teile auf die Bühne bringen ----------
  const NAMEN = {
    lk: ['Linke Herzkammer', 'Der stärkste Teil. Drückt frisches Blut in den ganzen Körper.'],
    rk: ['Rechte Herzkammer', 'Pumpt verbrauchtes Blut in die Lunge.'],
    ra: ['Rechter Vorhof', 'Sammelt verbrauchtes Blut aus dem Körper und füllt die rechte Kammer.'],
    la: ['Linker Vorhof', 'Sammelt frisches Blut aus der Lunge. Er liegt fast ganz hinten.'],
    aorta: ['Hauptschlagader', 'Auch Aorta genannt. Die größte Ader, sie bringt frisches Blut in den Körper.'],
    lunge: ['Lungenarterie', 'Bringt verbrauchtes Blut zur Lunge. Dort holt es neuen Sauerstoff.'],
    oben: ['Obere Hohlvene', 'Bringt verbrauchtes Blut aus Kopf und Armen zurück.'],
    unten: ['Untere Hohlvene', 'Bringt verbrauchtes Blut aus Bauch und Beinen zurück.'],
    vene: ['Lungenvenen', 'Bringen frisches Blut aus der Lunge. Meist sind es vier.'],
    kranz: ['Herzkranzgefäße', 'Versorgen den Herzmuskel selbst mit Blut. Ist eines verstopft, droht ein Herzinfarkt.'],
  };
  const STAERKE = (z, d) => d * Math.min(1, z.s.N / 64000);
  function teil(z, name, zug, dichte = 1, dauer = 1.2) {
    const s = z.s, h = s.herz, m = z.mass, Q = bauen().P[name], n = Math.floor(Q.length * STAERKE(z, dichte)), P = new Array(n * 11), g = klemm(m / 205, .62, 1.25) / Math.sqrt(Math.max(.5, STAERKE(z, dichte))), id = h.ids[name] = h.ids[name] || s.naechste++, folge = new Float32Array(n);
    for (let i = 0, k = 0; i < n; i++) { const q = Q[i]; P[k++] = q[0] * m; P[k++] = q[1] * m; P[k++] = q[2] * m; for (let j = 3; j < 10; j++) P[k++] = q[j]; P[k++] = q[10] * g; folge[i] = q[11]; }
    s.teil(P, { id, spin: 1 + NR[name] / 32, zug, dauer, reihe: (p, q) => folge[q / 11] });
    h.ab[NR[name] * 2] = s.zeit; h.ab[NR[name] * 2 + 1] = still() ? 0 : zug; h.nr[id] = NR[name];
    if (NAMEN[name]) z.treffer.push({ id, name: NAMEN[name][0], wert: NAMEN[name][0], info: NAMEN[name][1], d: (X, Y) => treffen(z, name, X, Y) });
  }
  // Blutkörperchen, die eine Bahn entlangwandern. art: 10 gestoßen (Schlagadern), 12 gesaugt (Venen), 13 durch die Kammern
  function blut(z, q, r, farbe, art, name, spuren, warten, rand) {
    const s = z.s, h = s.herz, m = z.mass, [A, B, N, Ca, Cb, T, M] = s.d, R = rahmen(q), n = q.length - 1, c = rgb(farbe === 'rot' ? '#ff7a5c' : '#8fb6ff'), ruhe = still();
    for (let k = 0; k < spuren; k++) { const w = k * 2.39996, e = r * .62 * Math.sqrt((k + .5) / spuren); for (let i = 0; i < n && s.frei.length; i++) {
      const o = (j) => mal(plus(plus(q[j], R[j][1], Math.cos(w) * e), R[j][2], Math.sin(w) * e), m), l = lang(minus(q[i + 1], q[i])), j = s.frei.pop();
      A.set(o(i), j * 3); B.set([...o(i + 1), 1 + art / 32], j * 4); N.set([rand && i === 0 ? 1 : rand && i === n - 1 ? 2 : 0, r * m * 1.1, 0], j * 3); Ca.set([...c, 0], j * 4); Cb.set([...c, 1], j * 4);
      const g = (art > 12 ? 10 : 13) * klemm(m / 205, .7, 1.2) * (.75 + .5 * ((k * 7) % 5) / 4); T.set([s.zeit + (ruhe ? 0 : warten), .9, g, g], j * 4); M[j * 3 + 1] = h.ids[name] || 0; M[j * 3 + 2] = ruhe ? 1e-6 : .55 / Math.max(.02, l);
    } } s.dirty = true;
  }
  function kreislauf(z, f = 1) {
    const sp = (n) => Math.max(2, Math.round(n * STAERKE(z, f)));
    for (const r of ADERN) { const q = kurve(r.pfad, Math.max(5, Math.round(r.pfad.length * 1.7))), e = r.offen[0] ? q.length - 1 : 0, v = norm(minus(q[e], q[e ? e - 1 : 1])), p = plus(q[e], v, .055), rad = r.pfad.reduce((a, b) => a + b[3], 0) / r.pfad.length; if (e) q.push(p); else q.unshift(p); blut(z, q, rad, r.f, r.teil === 'aorta' || r.teil === 'lunge' ? 10 : 12, r.teil, sp(rad > .07 ? 12 : 6), r.ab * 1.2, true); }
    for (const r of INNEN) blut(z, kurve(r.pfad, 14), .10, r.f, 13, r.teil, sp(9), .4, true);
  }
  function schlagen(z) { z.s.herz.schlagAb = z.s.zeit; }

  // ---------- Antippen: Strahl durch das Netz, das vorderste Dreieck gewinnt ----------
  let letzter = { k: '' };
  function strahl(z, X, Y) {
    const s = z.s, k = [X, Y, s.R[0], s.R[4], s.zoom, s.zeit].join(); if (letzter.k === k) return letzter;
    const { M, I, P } = bauen(), m = z.mass, n = M.length / 11, S = new Float32Array(n * 3), [x0, y0] = s.mitte;
    for (let i = 0; i < n; i++) { const q = s.schirm(M[i * 11] * m, M[i * 11 + 1] * m, M[i * 11 + 2] * m); S[i * 3] = q[0] - x0 - X; S[i * 3 + 1] = q[1] - y0 - Y; S[i * 3 + 2] = q[2]; }
    let tiefe = -1e9, nr = 0, nah = 1e9, rand = 0;
    for (let i = 0; i < I.length; i += 3) {
      const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3, u = S[b] * S[c + 1] - S[c] * S[b + 1], v = S[c] * S[a + 1] - S[a] * S[c + 1], w = S[a] * S[b + 1] - S[b] * S[a + 1];
      if (!((u >= 0 && v >= 0 && w >= 0) || (u <= 0 && v <= 0 && w <= 0))) continue; const g = u + v + w; if (!g) continue; const t = (u * S[a + 2] + v * S[b + 2] + w * S[c + 2]) / g; if (t > tiefe) { tiefe = t; nr = M[(u > v ? (u > w ? I[i] : I[i + 2]) : v > w ? I[i + 1] : I[i + 2]) * 11 + 9]; }
    }
    if (!nr) for (let i = 0; i < n; i++) { const d = Math.hypot(S[i * 3], S[i * 3 + 1]); if (d < nah) { nah = d; rand = M[i * 11 + 9]; } }
    let kr = 1e9; if (nr && nr < 5) for (const q of P.kranz) if (q[10] > 6.35) {   // nur die Hauptäste, sonst ist die Kammer kaum zu treffen
      const e = s.schirm(q[0] * m, q[1] * m, q[2] * m); if (e[2] > tiefe - 12) kr = Math.min(kr, Math.hypot(e[0] - x0 - X, e[1] - y0 - Y)); }
    return (letzter = { k, nr, nah, rand, kr });
  }
  function treffen(z, name, X, Y) {
    const h = z.s.herz, b = h && h.vorn > .5 && h.schilder && h.schilder.find((q) => X > q[1] && X < q[3] && Y > q[2] && Y < q[4]); if (b) return b[0] === name ? -2 : 999;
    const t = strahl(z, X, Y), n = NR[name]; if (name === 'kranz') return t.kr < 6 ? -1 : 999; return t.nr === n ? 0 : !t.nr && t.rand === n ? 12 + t.nah : 999; }

  // ---------- Schrift: wohin das Blut fließt. Nur von vorn zu sehen, beim Drehen tritt sie zurück ----------
  function schilder(z) {
    const s = z.s, h = s.herz, m = z.mass, o = -(z.u - z.o) / 2;
    const setze = (zeilen, aus, x, y, name, anker, von) => {
      const P = [], c = rgb(name === 'aorta' || name === 'vene' ? '#ffa08c' : '#a9c5ff'); let b = 0; zeilen.forEach((t, i) => { b = Math.max(b, z.text(P, t, x, y + i * 18, { px: 15, aus, farbe: c }).b); });
      (h.schilder = h.schilder || []).push([name, aus === 'links' ? x - 8 : x - b - 4, y - 5, aus === 'links' ? x + b + 4 : x + 8, y + 41]);
      s.teil(P, { id: h.ids[name], spin: .25, zug: .3, dauer: .9 });
      const Q = [], A = mal(anker, m), n = 9; for (let i = 0; i <= n; i++) Q.push(...A, von[0], von[1], i / n * .9, ...c, .85, 2); s.teil(Q, { id: h.ids[name], spin: 1.75, zug: .3, dauer: .9 });
    };
    setze(['aus dem', 'Körper'], 'links', z.l, o + 2, 'oben', [-.315, -.83, -.02], [z.l + 58, o + 20]);
    setze(['in den', 'Körper'], 'rechts', z.r, o + 2, 'aorta', [.25, -.96, -.20], [z.r - 52, o + 14]);
    const y1 = Math.max(o + 60, -.70 * m), y2 = Math.max(y1 + 62, .13 * m), ab = (y, ziel) => Math.abs(ziel - y - 20) < 36 ? [z.r - 58, y + 28] : ziel > y ? [z.r - 20, y + 41] : [z.r - 24, y];   // Linie seitlich, unten oder oben ansetzen
    setze(['zur', 'Lunge'], 'rechts', z.r, y1, 'lunge', [.60, -.40, -.28], ab(y1, -.40 * m));
    setze(['aus der', 'Lunge'], 'rechts', z.r, y2, 'vene', [.61, .03, -.40], ab(y2, 0));
  }

  // ---------- Themen ----------
  setTimeout(vorrechnen, 1200);   // in kleinen Häppchen, damit nichts stockt

  window.ANTWORTEN.push(
    {
      id: 'herz', zeile: 'Dreh ein Herz und tippe auf seine Teile.', welt: 'herz', frage: 'Wie funktioniert das Herz?', worte: ['herz', 'blut', 'ader', 'puls', 'aorta'],
      bild: {
        kipp: -.15, wiegen: .42, hoch: 1.0, breit: .66,
        malen: (z) => { z.s.yaw = -.22; const h = einhaengen(z); for (const [n, zug] of [['lk', .9], ['rk', .9], ['ra', .6], ['la', .6], ['aorta', .9], ['lunge', .8], ['oben', .5], ['unten', .5], ['vene', .5], ['kranz', 1]]) teil(z, n, zug, .72, 1); z.treffer.length = 0; kreislauf(z, .75); h.schlagAb = z.s.zeit + 1; },
      },
      plan: [
        ...L(200, { kopf: { art: 'modell', titel: 'So schlägt dein Herz', unter: 'Rot ist frisches Blut, Blau ist verbrauchtes', kipp: -.17, yaw: -.2, wiegen: .24, hoch: 1.02, breit: .70 } }),
        ...L(0, { satz: 'Dein Herz ist ein Muskel aus zwei Pumpen.' }),
        ...L(2300, { mal: (z) => { einhaengen(z); teil(z, 'lk', 2.2); teil(z, 'rk', 2.2); } }),   // von der Spitze aus gewickelt
        ...L(320, { mal: (z) => teil(z, 'ra', .8) }, { mal: (z) => teil(z, 'la', .8) }),
        ...L(0, { satz: 'Die rechte schickt Blut zur Lunge, die linke in den ganzen Körper.' }),
        ...L(320, { mal: (z) => { teil(z, 'oben', .7); teil(z, 'unten', .7); } }, { mal: (z) => { teil(z, 'lunge', 1); teil(z, 'vene', .7); } }, { mal: (z) => teil(z, 'aorta', 1.4) }),
        ...L(1700, { mal: (z) => teil(z, 'kranz', 1.6) }),
        ...L(500, { mal: (z) => { kreislauf(z); schlagen(z); } }, { mal: schilder }),
      ],
      mehr: {
        text: 'Rechts und links sind aus Sicht des Körpers gemeint. Die rechte Herzhälfte siehst du deshalb auf der linken Seite. Bei jedem Schlag ziehen sich erst die Vorhöfe zusammen, kurz danach die Kammern. Die Muskelfasern laufen schräg um die Kammern, darum wringt sich das Herz dabei aus wie ein nasses Tuch. Das Modell ist vereinfacht: Der Muskel der rechten Hälfte ist in Wirklichkeit auch rot, hier ist er blau, damit du den Weg des Blutes erkennst. Herzklappen und viele kleine Adern fehlen, und der Herzschlag ist vereinfacht nachgebildet.',
        quelle: ['Basic Human Anatomy, Dartmouth Medical School, Kapitel 23', 'https://humananatomy.host.dartmouth.edu/BHA/public_html/part_4/chapter_23.html'],
      },
    },
  );
})();
