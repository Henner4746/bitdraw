/* Thema sonnensystem. Nur diese Datei gehört dem Thema; Regeln in ../../THEMA.md
   Idee: echtes Licht. Teilchen decken sich ab (add: false), werden nach Tiefe sortiert und
   tragen Sonnenlicht, Nachtseite und Schatten schon in ihrer Farbe. */
(() => {
  'use strict';
  window.WELTEN.weltraum = { grund: '#05070f', tinte: '#f6f1e6', leise: '#c5c9da', flaeche: '#1a2036', farben: ['#ffc56b', '#86b6ff', '#ec7a4c', '#ece4d2', '#93e0dd', '#dcb98a'], form: 1.6, add: false, halo: 9, wirbel: 95 };

  // ---------- Rechnen ----------
  const TAU = Math.PI * 2, klemm = (v, a, b) => Math.max(a, Math.min(b, v)), zufall = Math.random;
  const stufe = (a, b, x) => { const t = klemm((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  const misch = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const einheit = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
  const punkt = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const streu = (x, y, z) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
  function rauschen(x, y, z) {
    const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), w = (t) => t * t * (3 - 2 * t), u = w(x - X), v = w(y - Y), t = w(z - Z), l = (a, b, f) => a + (b - a) * f;
    const e = (k) => l(l(streu(X, Y, Z + k), streu(X + 1, Y, Z + k), u), l(streu(X, Y + 1, Z + k), streu(X + 1, Y + 1, Z + k), u), v);
    return l(e(0), e(1), t);
  }
  const wolke = (x, y, z) => rauschen(x, y, z) * .55 + rauschen(x * 2.1, y * 2.1, z * 2.1) * .29 + rauschen(x * 4.3, y * 4.3, z * 4.3) * .16;
  // Drehung: erst um die Blickachse quer (nicken), dann in der Bildebene (rollen). Spaltenweise wie im Motor.
  function lage(nick, roll) { const a = Math.cos(nick), b = Math.sin(nick), c = Math.cos(roll), d = Math.sin(roll); return [c, d, 0, -d * a, c * a, b, d * b, -c * b, a]; }
  const hin = (D, x, y, z) => [D[0] * x + D[3] * y + D[6] * z, D[1] * x + D[4] * y + D[7] * z, D[2] * x + D[5] * y + D[8] * z];
  const her = (D, v) => [D[0] * v[0] + D[1] * v[1] + D[2] * v[2], D[3] * v[0] + D[4] * v[1] + D[5] * v[2], D[6] * v[0] + D[7] * v[1] + D[8] * v[2]];

  // ---------- Oberflächen: Punkt auf der Einheitskugel (y = Nord, z = zum Betrachter) -> Farbe ----------
  const baender = (liste) => { const s = liste.map(([b, f]) => [b, hex(f)]); return (b) => { let i = 0; while (i < s.length - 2 && b > s[i + 1][0]) i++; return misch(s[i][1], s[i + 1][1], stufe(s[i][0], s[i + 1][0], b)); }; };
  const grad = (y) => Math.asin(klemm(y, -1, 1)) * 57.296;
  const J = baender([[-90, '#75695f'], [-62, '#9a866f'], [-50, '#cdb592'], [-43, '#a07a56'], [-37, '#e2cda6'], [-28, '#f0dfbd'], [-21, '#a6532c'], [-9, '#b5613a'], [-5, '#f5e8cc'], [4, '#fbf0d8'], [7, '#97421f'], [17, '#b86335'], [21, '#efdcb6'], [29, '#c58f5e'], [35, '#e4caa0'], [47, '#a3815f'], [64, '#8f7c69'], [90, '#71675f']]);
  const S = baender([[-90, '#a78f62'], [-62, '#cdb07a'], [-42, '#e8cd95'], [-26, '#d9b06c'], [-12, '#f3dcaa'], [0, '#fdecc4'], [10, '#f0d398'], [21, '#d6aa66'], [33, '#e8cc92'], [48, '#c9a972'], [68, '#a3977c'], [90, '#86897e']]);
  const ERDE = ['.........iiiiiii....................', '.....iiiii..iiii...........###......', '.#########.#ii..#..#################', '.....####.##.....#.#############..#.', '......######.....######ddddd#####...', '......#####......##..#dddddd####....', '.......d#.......ddddddddd#####......', '........##......ddddddd..#.##.#.....', '..........###....#####d.....##......', '..........#####....###......#####...', '...........####....####........##...', '...........###.....dd#.......dddd#..', '...........##.......#........#.##..#', '..........##.......................#', '...........#........................', '...........ii..........iiiiiiiiiiii.', 'iiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiii', 'iiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiii'];
  const F = Object.fromEntries(Object.entries({ meer: '#1557c4', tief: '#0b3a94', land: '#3f9a4b', wald: '#2c7a3c', wueste: '#d8b06a', eis: '#eef6ff', weiss: '#ffffff', fleck: '#c23a16', kragen: '#f7e7c9', mars: '#d9643a', rost: '#8c3b22', sand: '#eea26c', venus: '#f6dca0', venus2: '#cf9448', merkur: '#a79a8e', merkur2: '#6d635c', uranus: '#a5e6e6', uranus2: '#d9f7f3', neptun: '#3d74ec', neptun2: '#2148b8', sonne1: '#fff3c4', sonne2: '#ffc235', sonne3: '#ff8a1e' }).map(([k, v]) => [k, hex(v)]));
  const KRATER = Array.from({ length: 34 }, (_, i) => { const y = streu(i, 3, 1) * 2 - 1, w = streu(i, 5, 2) * TAU, r = Math.sqrt(1 - y * y); return [Math.cos(w) * r, y, Math.sin(w) * r, .08 + .16 * streu(i, 7, 3) ** 2]; });
  const HAUT = {
    Jupiter(x, y, z, gross) {
      const b = grad(y), l = Math.atan2(x, z), t = wolke(x * 4 + 7, y * 13, z * 4) - .5, u = rauschen(x * 11, y * 30, z * 11) - .5;
      const dx = (l - .34) / (.125 * (gross || 1)), dy = (b + 22) / (5.6 * (gross || 1)), d = Math.hypot(dx, dy);
      let f = J(b + t * 9 + u * 3); f = f.map((v) => v * (1 + t * .22 + u * .1));
      if (d < 1.75) f = misch(misch(F.fleck, hex('#e0714a'), stufe(.2, .95, d) * .5), d < 1.05 ? F.fleck : misch(F.kragen, f, stufe(1.25, 1.75, d)), stufe(.82, 1.12, d));
      return f;
    },
    Saturn(x, y, z) { const b = grad(y), t = wolke(x * 2, y * 16, z * 2) - .5; return S(b + t * 5).map((v) => v * (1 + t * .12)); },
    Erde(x, y, z) {
      const b = grad(y) + (wolke(x * 5, y * 5, z * 5) - .5) * 11, l = Math.atan2(x, z) * 57.296 + 18 + (wolke(x * 5 + 9, y * 5, z * 5) - .5) * 11;
      const art = ERDE[klemm(Math.floor((90 - b) / 10), 0, 17)][((Math.floor((l + 180) / 10) % 36) + 36) % 36];
      const f = art === '#' ? misch(F.land, F.wald, rauschen(x * 9, y * 9, z * 9)) : art === 'd' ? F.wueste : art === 'i' ? F.eis : misch(F.tief, F.meer, .4 + .6 * rauschen(x * 3, y * 3, z * 3));
      return misch(f, F.weiss, stufe(.56, .7, wolke(x * 3.2 + 20, y * 6.5, z * 3.2)) * .92);
    },
    Mars(x, y, z) { const n = wolke(x * 2.6 + 3, y * 2.6, z * 2.6), b = grad(y); if (b > 76 + n * 12 || b < -84 + n * 10) return F.eis; return n < .5 ? misch(F.rost, F.mars, stufe(.34, .5, n)) : misch(F.mars, F.sand, stufe(.5, .72, n)); },
    Venus(x, y, z) { const n = wolke(x * 2 + y * 1.6, y * 5 - Math.abs(x) * 1.5, z * 2); return misch(F.venus2, F.venus, stufe(.32, .62, n)); },
    Merkur(x, y, z) { let f = misch(F.merkur2, F.merkur, stufe(.3, .66, wolke(x * 3, y * 3, z * 3))), h = 1; for (const k of KRATER) { const d = Math.hypot(x - k[0], y - k[1], z - k[2]) / k[3]; if (d < 1.25) h *= d < .85 ? .72 : 1.28; } return f.map((v) => v * h); },
    Uranus(x, y, z) { return misch(F.uranus, F.uranus2, stufe(.45, 1, y) * .8 + (wolke(x, y * 5, z) - .5) * .25); },
    Neptun(x, y, z) {
      const n = wolke(x * 1.6, y * 8, z * 1.6), b = grad(y), l = Math.atan2(x, z), d = Math.hypot((l - .25) / .28, (b + 18) / 8); let f = misch(F.neptun2, F.neptun, stufe(.3, .62, n));
      if (d < 1.2) f = misch(hex('#16307e'), f, stufe(.7, 1.2, d));
      const s = Math.max(0, 1 - Math.abs(b + 29 - Math.sin(l * 3) * 2) / 2.4) * stufe(.5, .62, rauschen(x * 5, 2, z * 5)) + Math.max(0, 1 - Math.abs(b - 27) / 1.8) * stufe(.55, .7, rauschen(x * 4, 7, z * 4)); return misch(f, F.weiss, klemm(s, 0, 1) * .8);
    },
    Sonne(x, y, z) { const n = wolke(x * 3.4, y * 3.4, z * 3.4), m = rauschen(x * 9, y * 9, z * 9); return misch(misch(F.sonne3, F.sonne2, stufe(.22, .44, n)), F.sonne1, stufe(.4, .66, n * .65 + m * .35)); },
  };
  // Lufthülle: Farbe, die am beleuchteten Rand aufleuchtet
  const LUFT = { Erde: hex('#8fc6ff'), Venus: hex('#ffeec4'), Neptun: hex('#8db4ff'), Uranus: hex('#e6ffff'), Mars: hex('#ffc49a') };

  // Saturnringe, Maße in Saturnradien nach dem NASA-Datenblatt: C 1,24–1,53, B bis 1,95, Cassini-Lücke bis 2,03, A bis 2,27, Encke-Lücke 2,21
  function ringDichte(q) {
    if (q < 1.239 || q > 2.27) return 0; const f = rauschen(q * 70, 1, 1), g = rauschen(q * 23, 4, 1);
    if (q < 1.526) return .1 + .22 * stufe(1.239, 1.526, q) + .12 * f * g;
    if (q < 1.95) return klemm(.72 + .4 * (g - .4) + .2 * (f - .5), .35, 1);
    if (q < 2.03) return .035;
    if (q > 2.207 && q < 2.221) return 0;
    return klemm(.58 + .22 * (f - .5) + .12 * (g - .5), .3, .8);
  }
  const RING = [hex('#8d7f6c'), hex('#f7e6c4'), hex('#d8c29a'), hex('#cfc3b0')];
  const ringFarbe = (q) => (q < 1.526 ? RING[0] : q < 1.95 ? misch(RING[2], RING[1], klemm(rauschen(q * 31, 8, 2) * .9 + (q - 1.526) * .7, 0, 1)) : RING[3]);

  /* Kugel aus Teilchen. o: x y z r n haut lage licht fuell platt gr lon vorn gross ring
     vorn: nur die sichtbare Hälfte, ohne Normale (flache Grafiken) */
  function kugel(P, o) {
    const n = Math.round(o.n * (o.vorn ? 2 : 1)), D = o.lage, pl = o.platt || 1, cl = Math.cos(o.lon || 0), sl = Math.sin(o.lon || 0), L = o.licht, Ll = L && her(D, L), haut = HAUT[o.haut], luft = LUFT[o.haut], fu = o.fuell == null ? .1 : o.fuell, gr = Math.max(1.05, (o.dick || 1.52) * o.r * Math.sqrt(12.57 / n));
    for (let i = 0; i < n; i++) {
      const y = 1 - 2 * (i + .5) / n, e = Math.sqrt(1 - y * y), w = i * 2.399963, x = Math.cos(w) * e, z = Math.sin(w) * e;
      const N = einheit(hin(D, x, -y / pl, z)); if (o.vorn && N[2] < -.02) continue;
      const q = hin(D, x, -y * pl, z); let f = haut(x * cl + z * sl, y, z * cl - x * sl, o.gross);
      if (L) {
        const d = punkt(N, L); let h = Math.pow(stufe(-.16, 1.02, d), .8);
        if (o.ring && Ll[1]) { const t = (y * pl) / Ll[1]; if (t > 0) h *= 1 - .86 * Math.min(1, ringDichte(Math.hypot(x + Ll[0] * t, z + Ll[2] * t)) * 1.25); }
        const rand = o.vorn || o.rand ? .62 + .38 * Math.pow(klemm(o.rand ? punkt(N, o.rand) : N[2], 0, 1), .55) : 1, m = (fu + (1 - fu) * h) * rand;
        f = [f[0] * m * 1.06 + .006, f[1] * m * 1.01 + .008, f[2] * m + .02];
        if (luft) f = misch(f, luft, Math.pow(1 - klemm(o.rand ? punkt(N, o.rand) : N[2], 0, 1), 3) * stufe(-.1, .5, d) * .75);
      }
      P.push(o.x + q[0] * o.r, o.y + q[1] * o.r, o.z + q[2] * o.r, ...(o.vorn || o.ohne ? [0, 0, 0] : N), f[0], f[1], f[2], o.a || 1, gr * (.92 + zufall() * .16));
    }
  }
  // Liegt die Kugel zwischen Ringteilchen und Sonne? 1 = voller Schatten
  function ringSchatten(x, z, Ll, pl) { const a = Ll[0] ** 2 + (Ll[1] / pl) ** 2 + Ll[2] ** 2, b = x * Ll[0] + z * Ll[2]; return b < 0 ? stufe(-.06, .05, b * b - a * (x * x + z * z - 1)) : 0; }
  function ringe(P, o) {   // feine Rillen wie auf den Cassini-Bildern, dazwischen einzelne blitzende Eisbrocken
    const D = o.lage, Ll = her(D, o.licht), pl = o.platt, tief = o.schatten == null ? .95 : o.schatten, ds = klemm(1.9 / o.r, .014, .07), rillen = []; let summe = 0;
    for (let q = 1.245; q < 2.268; q += ds) { const d = ringDichte(q) * q; if (d > 0) { rillen.push([q, d, .66 + .5 * rauschen(q * 47, 3, 7)]); summe += d; } }
    const setze = (q, w, hell, gr) => {
      const x = Math.cos(w) * q, z = Math.sin(w) * q, p = hin(D, x, 0, z); if (o.vorn && p[2] < 0) { const k = her(D, [p[0], p[1], 0]); if (Math.hypot(k[0], k[1] / pl, k[2]) < 1) return; }
      const f = ringFarbe(q), m = hell * (1 - tief * ringSchatten(x, z, Ll, pl)); P.push(o.x + p[0] * o.r, o.y + p[1] * o.r, o.z + p[2] * o.r, 0, 0, 0, Math.min(1, f[0] * m), Math.min(1, f[1] * m), Math.min(1, f[2] * m), q < 1.526 ? .55 : .95, gr);
    };
    for (const [q, d, h] of rillen) { const n = Math.round(o.n * .94 * d / summe), w0 = zufall() * TAU; for (let k = 0; k < n; k++) setze(q + (zufall() - .5) * ds * .35, w0 + (k + (zufall() - .5) * .5) / n * TAU, h * (.9 + zufall() * .2), o.gr * (.88 + zufall() * .24)); }
    for (let i = 0; i < o.n * .06; i++) { const g = rillen[zufall() * rillen.length | 0]; if (zufall() < g[1]) setze(g[0] + (zufall() - .5) * ds, zufall() * TAU, 1.5, o.gr * (1 + zufall() * .5)); }
  }

  // ---------- Plätze im Vorrat: Wer einen höheren Platz hat, wird später gezeichnet und deckt ab ----------
  const BREIT = [3, 4, 3, 4, 4, 4, 3];
  function tausch(s, i, j) { s.d.forEach((d, k) => { const b = BREIT[k]; for (let e = 0; e < b; e++) { const t = d[i * b + e]; d[i * b + e] = d[j * b + e]; d[j * b + e] = t; } }); }
  function platz(s, a, n) {   // die nächsten n Teilchen kommen auf die Plätze a, a+1 …; eben noch Sichtbares zuerst
    const frei = s.frei, wo = new Int32Array(s.N).fill(-1), neu = []; frei.forEach((i, k) => { wo[i] = k; });
    for (let j = a; j < a + n && j < s.N && frei.length; j++) { const i = frei.pop(); wo[i] = -1; if (i !== j) { tausch(s, i, j); if (wo[j] >= 0) { frei[wo[j]] = i; wo[i] = wo[j]; wo[j] = -1; } } neu.push(j); }
    for (let k = neu.length - 1; k >= 0; k--) frei.push(neu[k]);
    return neu.length;
  }
  function teil(s, ebene, P, o) { const n = platz(s, ebene.von, Math.min(P.length / 11, ebene.bis - ebene.von)); if (!n) return { id: o.id, liste: [] }; if (n < P.length / 11) P = duenner(P, n); ebene.von += n; return s.teil(P, o); }
  function duenner(P, n) { const m = P.length / 11, Q = []; for (let k = 0; k < n; k++) { const q = Math.floor(k * m / n) * 11; for (let e = 0; e < 11; e++) Q.push(P[q + e]); } return Q; }
  function sortieren(s, a, b) {   // hinten zuerst, damit Vorderes abdeckt
    const M = s.d[6], B = s.d[1], R = s.R, idx = []; for (let i = a; i < b; i++) if (M[i * 3 + 1] > 0) idx.push(i);
    const n = idx.length; if (!n) return; const t = new Float32Array(n); let lo = 1e9, hi = -1e9;
    for (let k = 0; k < n; k++) { const i = idx[k] * 4, v = R[2] * B[i] + R[5] * B[i + 1] + R[8] * B[i + 2]; t[k] = v; if (v < lo) lo = v; if (v > hi) hi = v; }
    const K = 4096, z = new Int32Array(K + 1), f = (K - 1) / (hi - lo || 1), o = new Int32Array(n);
    for (let k = 0; k < n; k++) z[((t[k] - lo) * f | 0) + 1]++; for (let k = 0; k < K; k++) z[k + 1] += z[k]; for (let k = 0; k < n; k++) o[z[(t[k] - lo) * f | 0]++] = idx[k];
    s.d.forEach((d, k) => { const w = BREIT[k], c = d.slice(a * w, b * w); for (let j = 0; j < n; j++) { const q = (o[j] - a) * w, p = idx[j] * w; for (let e = 0; e < w; e++) d[p + e] = c[q + e]; } }); s.dirty = true;
  }
  // Perlen, die nahtlos im Kreis laufen. Alle einer Kette haben dieselbe Phase, sonst springen sie. Der Motor versetzt
  // fließende Teilchen je nach Phase um bis zu 2,5 px; diese Phasen liegen fast genau auf der Linie.
  const PHASEN = []; for (let i = 1; i < 60000 && PHASEN.length < 24; i++) { const v = i / 60000; if (Math.abs((v * 91.7) % 1 - .5) < .05 && Math.abs((v * 47.3) % 1 - .5) < .05 && !PHASEN.some((q) => Math.abs(q - v) < .004)) PHASEN.push(v); }
  function kette(s, ebene, k, ecke, farbe, gr, tempo, id, warten) {
    k = platz(s, ebene.von, Math.min(k, ebene.bis - ebene.von)); ebene.von += k; const perlen = s.frei.slice(s.frei.length - k), phase = PHASEN[zufall() * PHASEN.length | 0];
    for (let i = 0; i < k; i++) s.fluss(ecke(i / k), ecke((i + 1) / k), 1, farbe(i / k), gr, tempo, { spin: 1, id, warten });
    for (const i of perlen) s.d[6][i * 3] = phase;
  }
  // Ferne Sterne, ganz hinten
  function sterne(s, ebene, n, o, u, frei) { const P = [], f = [[1, .9, .76], [.8, .88, 1], [1, 1, 1]]; for (let i = 0; i < n; i++) { const h = zufall() ** 3, x = (zufall() - .5) * s.W, y = o + zufall() * (u - o); if (frei && frei(x, y)) continue; P.push(x, y, 0, 0, 0, 0, ...f[i % 3], .16 + .7 * h, .9 + h * 1.1); } teil(s, ebene, P, { zug: .8, dauer: 1.4 }); }
  let takt = 0;
  function tiefeHalten(z, a, b, gilt) {
    clearInterval(takt); const s = z.s, k = z.k; gilt = gilt || (() => z.k === k && z.art === 'modell'); let alt = [...s.R];
    takt = setInterval(() => { if (!gilt()) { clearInterval(takt); return; } const R = s.R; if (Math.abs(R[2] - alt[2]) + Math.abs(R[5] - alt[5]) + Math.abs(R[8] - alt[8]) < .1) return; alt = [...R]; sortieren(s, a, b); }, 90);
  }
  // Reihenfolge von hinten nach vorn: Licht (im ersten Fünftel, nur das bekommt vom Motor einen Schein), freier Staub, Modell, Schrift
  const ebenen = (s, licht, modell, schrift) => { if (s.N > 60000) schrift *= 2.5;   // feine Schrift braucht mehr Teilchen
    const h = Math.ceil(s.N / 5), m = Math.max(h, Math.floor(s.N - schrift - modell * sparsam(s))); for (const i of s.frei) if (i >= m) s.d[4][i * 4 + 3] = 0; /* kein Staub vor den Planeten */ return { licht: { von: h - licht, bis: h }, modell: { von: m, bis: s.N - schrift, start: m }, schrift: { von: s.N - schrift, bis: s.N } }; };
  // Der Titel kommt aus der gemeinsamen Datei und liegt verstreut im Vorrat. Nach ganz oben geholt, bleibt er scharf.
  function titelNachOben(s, ebene) {
    const M = s.d[6], wo = new Int32Array(s.N).fill(-1); s.frei.forEach((i, k) => { wo[i] = k; }); const a = ebene.von, titel = (i) => M[i * 3 + 1] === 9999;
    for (let i = 0; i < a; i++) { if (!titel(i)) continue; while (titel(ebene.von)) ebene.von++; if (ebene.von >= ebene.bis) break; const j = ebene.von++; if (wo[j] >= 0) { s.frei[wo[j]] = i; wo[i] = wo[j]; wo[j] = -1; } tausch(s, i, j); }
    s.dirty = true;
  }
  // Nach dem Zeichnen erscheint unten der Knopf mit der Folgefrage. Mehrzeilig schiebt er den Text in die Grafik; der Platz bleibt hier frei.
  const knopfLuft = (z) => (z.s.W < 380 ? 27 : 8);
  const sparsam = (s) => (s.N < 50000 ? .6 : 1);

  // ---------- Startmotiv: Saturn im Streiflicht ----------
  function titelSaturn(z) {
    const s = z.s, E = ebenen(s, 900, 40000, 200), r = Math.min(s.W * .253, z.mass * .66), D = lage(-.4, -.52), hoehe = .36, seite = 2.62, L = hin(D, Math.cos(hoehe) * Math.cos(seite), -Math.sin(hoehe), Math.cos(hoehe) * Math.sin(seite)), Ll = her(D, L), q = sparsam(s), R = [], K = [];
    s.kipp = 0; s.wiegen = .13; s.matrix(); s.kern = r * .9; sterne(s, E.licht, 300, 66 - s.mitte[1], s.mitte[1] - 50);
    kugel(K, { x: 0, y: 0, z: 0, r, n: 21000 * q, ohne: true, haut: 'Saturn', lage: D, licht: L, platt: .902, ring: true, fuell: .05 });   // ganze Kugel, man kann sie drehen
    ringe(R, { x: 0, y: 0, z: 0, r, n: 16500 * q, lage: D, licht: L, platt: .902, gr: 1.75 });
    teil(s, E.modell, K, { spin: 1, zug: .9, dauer: 1.1, reihe: (p, i) => (p[i + 1] + r) / (2 * r) });
    teil(s, E.modell, R, { spin: 1, zug: 1.3, dauer: 1.2, reihe: (p, i) => { const l = her(D, [p[i], p[i + 1], p[i + 2]]); return (Math.atan2(l[2], l[0]) + Math.PI) / TAU; } });
    // Eisbrocken kreisen im Ring, innen schneller als außen (Keplers Gesetz)
    for (const e of [1.6, 1.71, 1.83, 1.92, 2.07, 2.15, 2.24]) {
      const k = 62, ort = (a) => hin(D, Math.cos(-a * TAU) * e * r, 0, Math.sin(-a * TAU) * e * r);
      kette(s, E.modell, k, ort, (a) => { const m = 1 - .96 * ringSchatten(Math.cos(-a * TAU) * e, Math.sin(-a * TAU) * e, Ll, .902); return [m, .97 * m, .88 * m, 1]; }, 2.1, .95 / e ** 1.5 * k / TAU * .16, s.naechste++, 1.6);
    }
    sortieren(s, E.modell.start, E.modell.von); const m = z.motiv = {}; tiefeHalten(z, E.modell.start, E.modell.von, () => z.motiv === m);
  }

  // ---------- Aufbau des Sonnensystems ----------
  const AUSSEN = 1;
  // Bahn und Größe in Anteilen der äußersten Bahn, winkel in Grad auf dem Schirm (0 = rechts, 90 = vorn)
  const PLANETEN = [
    { name: 'Merkur', bahn: .215, r: .025, winkel: -34, n: 800, farbe: '#b9aca0', tempo: 47.4, wo: 'r', wert: '88 Tage', info: 'So lange braucht Merkur für eine Runde um die Sonne.' },
    { name: 'Venus', bahn: .3, r: .043, winkel: 168, n: 1500, farbe: '#f0cf8d', tempo: 35, wo: 'l', wert: '225 Tage', info: 'Für eine Runde um die Sonne. Heißester Planet.' },
    { name: 'Erde', bahn: .39, r: .052, winkel: 22, n: 2200, farbe: '#6fa8ff', tempo: 29.8, lon: 0, wo: 'u', wert: '365 Tage', info: 'Eine Runde um die Sonne ist unser Jahr.' },
    { name: 'Mars', bahn: .475, r: .038, winkel: -112, n: 1200, farbe: '#ef7c4f', tempo: 24.1, wo: 'l', wert: '687 Tage', info: 'Für eine Runde um die Sonne. Fast zwei Erdjahre.' },
    { name: 'Jupiter', bahn: .68, r: .138, winkel: 124, n: 5400, farbe: '#e8b98a', tempo: 13.1, gross: 1.45, wo: 'u', wert: '12 Jahre', info: 'Für eine Runde um die Sonne. Größter Planet. Sein roter Fleck ist ein Sturm.' },
    { name: 'Saturn', bahn: .835, r: .096, winkel: -38, n: 3600, farbe: '#f3d493', tempo: 9.7, platt: .902, roll: -.42, nick: -.2, ring: 3800, wo: 'o', weit: 1.45, wert: '29 Jahre', info: 'Für eine Runde um die Sonne. Seine Ringe bestehen fast nur aus Eis.' },
    { name: 'Uranus', bahn: .925, r: .066, winkel: 219, n: 2200, farbe: '#9fe5e3', tempo: 6.8, roll: 1.35, nick: .25, reif: 260, wo: 'u', weit: 1.5, wert: '84 Jahre', info: 'Für eine Runde um die Sonne. Uranus liegt auf der Seite.' },
    { name: 'Neptun', bahn: AUSSEN, r: .064, winkel: 57, n: 2200, farbe: '#5f8dff', tempo: 5.4, roll: .3, wo: 'u', wert: '165 Jahre', info: 'Für eine Runde um die Sonne. Am weitesten draußen.' },
  ];
  function anfang(z) {
    const s = z.s; z.eb = ebenen(s, 5600, 38000, 8200); z.eb.q = sparsam(s); titelNachOben(s, z.eb.schrift);
    const luft = knopfLuft(z) / 2, auf = luft + 5; s.mitte[1] -= auf; z.verschieben(auf); const hoch = (z.u - z.o) / 2 - luft; sterne(s, z.eb.licht, 260, 14 - hoch, hoch); const breit = s.W / 2 - 9, sin = klemm((hoch - 18) / (breit * 1.08), .5, .93); s.kipp = -Math.asin(sin); z.mass = Math.min(breit / 1.03, (hoch - 18) / (sin * 1.04));
    s.matrix(); tiefeHalten(z, z.eb.modell.start, z.eb.modell.bis);
  }
  const ordnen = (z) => sortieren(z.s, z.eb.modell.start, z.eb.modell.von);
  function antippen(z, t, mitte, rad) {
    z.treffer.push({ ...t, d: (X, Y) => { const s = z.s, x = X + s.mitte[0], y = Y + s.mitte[1], R = rad * s.zoom, q = s.schirm(...mitte), e = Math.hypot(x - q[0], y - q[1]); return e <= R + 2 ? -200 - q[2] : e - R + 12; } });
  }
  function schild(z, id, name, mitte, rad, wo, farbe) {
    const G = [], T = [], s = z.s, b = z.breite(name, 15, 400) + 2, h = 17, grund = hex(z.w.grund), o = wo === 'r' ? [rad + 6 + b / 2, -h / 2 - 1] : wo === 'l' ? [-rad - 6 - b / 2, -h / 2 - 1] : wo === 'o' ? [0, -rad - h - 5] : [0, rad + 4];
    for (let x = -b / 2 + 3; x <= b / 2 - 2; x += 4) for (const y of [6, 12]) G.push(...mitte, o[0] + x, o[1] + y, 0, ...grund, .6, 13);
    const t = z.text(T, name, o[0], o[1], { px: 15, aus: 'mitte', anker: mitte, farbe });
    const l = [...teil(s, z.eb.schrift, G, { id, spin: 2, zug: .2, dauer: .8 }).liste, ...teil(s, z.eb.schrift, T, { id, spin: 2, zug: .25, dauer: .9 }).liste];
    z.labels.push({ liste: l, anker: mitte, o, b: t.b, h, an: true, alpha: l.map((i) => s.d[4][i * 4 + 3]) });
  }
  function sonne(z) {
    const s = z.s, r = z.mass * .112, id = s.naechste++, q = z.eb.q, K = [], A = [], B = [], D = lage(0, 0);
    // Korona: Strahlen, die immer zum Betrachter zeigen
    for (let i = 0; i < 3000 * q; i++) {
      const w = zufall() * TAU, st = wolke(Math.cos(w) * 2.4 + 5, Math.sin(w) * 2.4 + 5, 1), fein = rauschen(Math.cos(w) * 14 + 30, Math.sin(w) * 14 + 30, 2), weit = .22 + 1.5 * stufe(.36, .72, st * .7 + fein * .3), t = -Math.log(1 - zufall() * .985) * .36 * weit, e = r * (.97 + t), al = klemm(.75 * Math.exp(-t * 1.5), .05, .8);
      K.push(0, 0, 0, Math.cos(w) * e, Math.sin(w) * e, 0, ...misch(F.sonne1, misch(F.sonne2, hex('#ff6a1c'), stufe(.2, 1.1, t)), stufe(0, .3, t)), al, 1.1 + zufall() * .8);
    }
    teil(s, z.eb.licht, K, { id, spin: 2, zug: .5, dauer: 1.3, reihe: (p, i) => klemm((Math.hypot(p[i + 3], p[i + 4]) / r - 1) / 1.2, 0, 1) });
    // Sonnenwind: Teilchen, die ständig nach außen ziehen
    platz(s, z.eb.licht.von, 260);
    for (let i = 0; i < 26; i++) { const w = i / 26 * TAU + zufall() * .2, h = (zufall() - .5) * .9, a = einheit([Math.cos(w), h, Math.sin(w)]), e = r * (1.9 + zufall() * 1.3); s.fluss(a.map((v) => v * r), a.map((v) => v * e), 10, [1, .78, .42, .5], 1.3, .1 + zufall() * .1, { spin: 1, id, warten: .9 }); }
    z.eb.licht.von += 260;
    kugel(A, { x: 0, y: 0, z: 0, r: r * .98, n: 1100, haut: 'Sonne', lage: D, ohne: true }); for (let i = 0; i < A.length; i += 11) { A[i + 6] = .98; A[i + 7] = .5; A[i + 8] = .1; }
    kugel(B, { x: 0, y: 0, z: 0, r, n: 3400 * q, haut: 'Sonne', lage: D, dick: 2.1 });
    for (const P of [A, B]) teil(s, z.eb.modell, P, { id, spin: 1, zug: .5, dauer: 1.1, reihe: (p, i) => Math.hypot(p[i], p[i + 1]) / r }); ordnen(z);
    z.sonne = { mitte: [0, 0, 0], rad: r * 1.55 }; antippen(z, { id, name: 'Sonne', wert: 'Ein Stern', info: 'Rund 109-mal so breit wie die Erde. Ihr Licht beleuchtet alle Planeten.' }, [0, 0, 0], r);
  }
  function planet(z, p) {
    const s = z.s, m = z.mass, id = s.naechste++, w0 = p.winkel * Math.PI / 180, R = p.bahn * m, M = [Math.cos(w0) * R, 0, Math.sin(w0) * R], r = p.r * m, q = z.eb.q, f = hex(p.farbe), O = [], K = [];
    // Bahn: hell dicht hinter dem Planeten, dann langsam dunkler. Blick von Norden: Alle laufen gegen den Uhrzeigersinn.
    const n = Math.round(R * TAU * .85 * q);
    for (let i = 0; i < n; i++) { const t = i / n, w = w0 + t * TAU, h = .3 + .7 * Math.pow(1 - t, 2.4), breit = .3, c = misch(f, [.8, .84, 1], .25 * t); O.push(Math.cos(w) * (R + (zufall() - .5) * breit), (zufall() - .5) * breit, Math.sin(w) * (R + (zufall() - .5) * breit), 0, 0, 0, ...c, h, 1.35 + 1.1 * Math.pow(1 - t, 4)); }
    teil(s, z.eb.modell, O, { id: 8000 + p.bahn * 100 | 0, spin: 1, zug: .9, dauer: .9, reihe: (P, i, t) => 1 - t });
    // Perlen auf der Bahn laufen im echten Tempoverhältnis (innen schnell, außen langsam)
    const k = Math.max(10, Math.round(R * TAU / 30)), perle = [...misch(f, [1, 1, 1], .6), 1];
    kette(s, z.eb.modell, k, (a) => [Math.cos(-a * TAU) * R, 0, Math.sin(-a * TAU) * R], () => perle, 2.2, p.tempo * .3 / (R * TAU / k), 8000 + p.bahn * 100 | 0, .9);
    // Licht kommt von der Sonne, leicht angehoben, damit auch vorn genug Tagseite zu sehen ist
    const L = einheit([-Math.cos(w0), -.62, -Math.sin(w0)]), blick = [0, Math.sin(s.kipp), Math.cos(s.kipp)], D = lage(-s.kipp - .38 + (p.nick || 0), p.roll || .08);
    kugel(K, { x: M[0], y: M[1], z: M[2], r, n: p.n * q, haut: p.name, gross: p.gross, lage: D, licht: L, rand: blick, fuell: .2, platt: p.platt, ring: !!p.ring, lon: p.lon || 0 });
    if (p.ring) ringe(K, { x: M[0], y: M[1], z: M[2], r, n: p.ring * q, lage: D, licht: L, platt: .902, gr: 1.1, schatten: .5 });
    if (p.reif) for (let i = 0; i < p.reif; i++) { const w = i / p.reif * TAU, v = hin(D, Math.cos(w) * 1.9, 0, Math.sin(w) * 1.9); K.push(M[0] + v[0] * r, M[1] + v[1] * r, M[2] + v[2] * r, 0, 0, 0, .78, .95, .95, .55, 1); }
    teil(s, z.eb.modell, K, { id, spin: 1, zug: .5, dauer: 1.15, reihe: (P, i) => klemm((P[i + 1] - M[1] + r) / (2 * r), 0, 1) }); ordnen(z);
    schild(z, id, p.name, M, r * (p.weit || 1), p.wo); antippen(z, { id, name: p.name, wert: p.wert, info: p.info }, M, r * (p.ring ? 1.6 : 1));
  }
  function guertel(z) {
    const s = z.s, id = s.naechste++, P = [], m = z.mass;
    for (let i = 0; i < 950 * z.eb.q; i++) { const w = zufall() * TAU, e = m * (.55 + (zufall() + zufall() - 1) * .03), h = .35 + zufall() * .5; P.push(Math.cos(w) * e, (zufall() - .5) * m * .02, Math.sin(w) * e, 0, 0, 0, .8 * h, .72 * h, .62 * h, .95, .9 + zufall() ** 4 * 1.4); }
    teil(s, z.eb.modell, P, { id, spin: 1, zug: .8, dauer: 1, reihe: (p, i) => (Math.atan2(p[i + 2], p[i]) + Math.PI) / TAU }); ordnen(z);
    z.treffer.push({ id, name: 'Zwischen Mars und Jupiter', wert: 'Asteroidengürtel', info: 'Viele Gesteinsbrocken, die um die Sonne kreisen. In echt liegen sie weit auseinander.', d: (X, Y) => { let b = 1e9; for (let i = 0; i < 48; i++) { const w = i / 48 * TAU, q = s.schirm(Math.cos(w) * m * .55, 0, Math.sin(w) * m * .55); b = Math.min(b, Math.hypot(X + s.mitte[0] - q[0], Y + s.mitte[1] - q[1])); } return b + 26; } });
  }

  // ---------- Größenvergleich: alles im selben Maßstab, auch der Sonnenrand ----------
  const de = (n, o) => n.toLocaleString('de-DE', o);
  const GROESSEN = [['Jupiter', 142984, 'In seine Breite passen gut elf Erden.'], ['Saturn', 120536, '9,4-mal so breit wie die Erde, ohne Ringe gemessen.'], ['Uranus', 51118], ['Neptun', 49528], ['Erde', 12756, 'Unser Planet.'], ['Venus', 12104, 'Fast so breit wie die Erde.'], ['Mars', 6792, 'Etwa halb so breit wie die Erde.'], ['Merkur', 4879, 'Nicht einmal halb so breit wie die Erde.']];
  const ROLL = -.66, NICK = -.3, RA = 2.27 * 120536 / 142984, RB = RA * Math.sin(-NICK), RX = Math.hypot(RA * Math.cos(ROLL), RB * Math.sin(ROLL)), RY = Math.hypot(RA * Math.sin(ROLL), RB * Math.cos(ROLL));   // schräg gestellte Ringe in Jupiterradien
  function verteilen(z) {
    const { l, r, o } = z, u = z.u - knopfLuft(z) + 3, B = r - l, H = u - o, A = {}, v = (n) => n / 142984, reihe4 = (y, R, x0) => ['Erde', 'Venus', 'Mars', 'Merkur'].forEach((n, i) => { const g = GROESSEN.find((q) => q[0] === n), b = (r - x0) / 4, x = x0 + b * (i + .5), q = v(g[1]) * R; A[n] = { x, y: y - q, tx: x, ty: y + 5, aus: 'mitte' }; });
    if (H > 320) {   // Jupiter links oben, Saturn schmiegt sich mit schrägem Ring daneben, ohne ihn zu berühren
      const x0 = l + 10, spalte = (r - x0) / 4; let R = B * .26, jx, jy, sx, sy, u2;
      for (;; R *= .985) {
        jx = l + 12 + R; jy = o + 6 + R; sx = r + 3 - RX * R; sy = o + 6 + RY * R;
        const nah = () => { for (let i = 0; i < 90; i++) { const w = i / 90 * TAU, a = Math.cos(w) * RA * R, b = Math.sin(w) * RB * R; if (Math.hypot(sx + a * Math.cos(ROLL) - b * Math.sin(ROLL) - jx, sy + a * Math.sin(ROLL) + b * Math.cos(ROLL) - jy) < R + 7) return true; } return Math.hypot(sx - jx, sy - jy) < R * 1.843 + 7; };
        while (nah()) sy += 2; u2 = Math.max(sy + RY * R, jy + R + 46) + 8 + .357 * R; if (u2 + .357 * R + 44 + 14 + .09 * R * 2 + 46 <= H + o) break;
      }
      A.Jupiter = { x: jx, y: jy, tx: jx - R * .12, ty: jy + R + 5, aus: 'mitte' }; A.Saturn = { x: sx, y: sy, tx: r, ty: sy + R * .84, aus: 'rechts' };
      A.Uranus = { x: x0 + spalte, y: u2, tx: x0 + spalte, ty: u2 + .357 * R + 5, aus: 'mitte' }; A.Neptun = { x: x0 + spalte * 3, y: u2, tx: x0 + spalte * 3, ty: u2 + .357 * R + 5, aus: 'mitte' };
      reihe4(u - 42, R, x0); return { R, A };
    }
    const R = Math.min((B - 92) / (2 + 2 * RX), (H - 100) / 2.2), jx = l + 8 + R, jy = o + 4 + R, sx = jx + R + 6 + RX * R, nx = r - 28, k = .357 * R;
    A.Jupiter = { x: jx, y: jy, tx: jx, ty: jy + R + 5, aus: 'mitte' }; A.Saturn = { x: sx, y: jy, tx: sx, ty: jy + R + 5, aus: 'mitte' };
    A.Uranus = { x: nx, y: o + k, tx: nx, ty: o + 2 * k + 3, aus: 'mitte' }; A.Neptun = { x: nx, y: o + 3 * k + 46, tx: nx, ty: o + 4 * k + 49, aus: 'mitte' };
    reihe4(u - 38, R, l + 4); return { R, A };
  }
  const SONNE_KM = 1391400;
  function sonnenrand(z) {
    const s = z.s; z.eb = ebenen(s, 4200, 33000, 13000); titelNachOben(s, z.eb.schrift); z.plan2 = verteilen(z); const orte = Object.values(z.plan2.A); sterne(s, z.eb.licht, 260, z.o, z.u - knopfLuft(z), (x, y) => orte.some((a) => y > a.ty - 4 && y < a.ty + 40 && x > a.tx - (a.aus === 'rechts' ? 84 : 44) && x < a.tx + (a.aus === 'links' ? 84 : 44))); const id = s.naechste++, q = sparsam(s), R = z.plan2.R * SONNE_KM / 142984, rand = -s.W / 2 + 24, y0 = (z.o + z.u) / 2, x0 = rand - R, P = [], h = Math.min(Math.sqrt(R * R - (R - 26) ** 2), s.H * .6);
    for (let i = 0; i < 3800 * q; i++) {
      const y = (((i * .754878) % 1) * 2 - 1) * h, kante = Math.sqrt(R * R - y * y) - R + 24, x = ((i * .56984) % 1) * (kante + 2) - 2; if (kante <= 0) continue; const tief = kante - x, n = wolke(x * .09, (y + y0) * .09, 3), m = rauschen(x * .3, y * .3, 9);
      P.push(-s.W / 2 + x, y0 + y, 0, 0, 0, 0, ...misch(misch(hex('#f2560f'), F.sonne2, stufe(0, 12, tief) * .8 + (n - .5) * .7), F.sonne1, stufe(5, 24, tief) * stufe(.3, .66, n * .6 + m * .4)), 1, 3.6);
    }
    for (let i = 0; i < 2000 * q; i++) {   // Korona über dem Rand
      const y = (zufall() * 2 - 1) * h, w = y / R, st = wolke(y * .035, 4, 4), t = -Math.log(1 - zufall() * .98) * (2 + 9 * stufe(.4, .7, st)), e = R + t; P.push(x0 + Math.cos(w) * e, y0 + Math.sin(w) * e, 0, 0, 0, 0, ...misch(F.sonne2, hex('#ff5a14'), stufe(0, 14, t)), klemm(.75 * Math.exp(-t * .13), .04, .75), 1.2 + zufall() * .5);
    }
    teil(s, z.eb.licht, P.splice(P.length - Math.round(2000 * q) * 11), { id, zug: .7, dauer: 1.2, reihe: (p, i) => Math.abs(p[i + 1] - y0) / h }); teil(s, z.eb.modell, P, { id, zug: .7, dauer: 1.1, reihe: (p, i) => Math.abs(p[i + 1] - y0) / h });
    z.treffer.push({ id, name: 'Sonne, nur ihr Rand', wert: de(SONNE_KM) + ' km', info: '109-mal so breit wie die Erde. Im selben Maßstab passt sie nicht ins Bild.', d: (X, Y) => Math.max(0, X - (x0 + Math.sqrt(Math.max(0, R * R - (Y - y0) ** 2))) - 4) + 1 });
  }
  function vergleich(z, g) {
    const [name, km, info] = g, s = z.s, { R, A } = z.plan2, a = A[name], r = R * km / 142984, id = s.naechste++, q = sparsam(s), P = [], T = [], sat = name === 'Saturn';
    const D = lage(sat ? NICK : name === 'Uranus' ? -.5 : -.14, { Saturn: ROLL, Uranus: 1.4, Erde: .4, Mars: .42, Neptun: .45 }[name] || .05), L = einheit([-.68, -.3, .67]);
    kugel(P, { x: a.x, y: a.y, z: 0, r, n: klemm(r * r * 1.65, 150, 10600) * q, vorn: true, haut: name, lage: D, licht: L, platt: sat ? .902 : name === 'Jupiter' ? .935 : 1, ring: sat, fuell: r < 8 ? .24 : .13 });
    if (sat) ringe(P, { x: a.x, y: a.y, z: 0, r, n: 6800 * q, vorn: true, lage: D, licht: L, platt: .902, gr: 1.5 });
    const start = z.eb.modell.von; teil(s, z.eb.modell, P, { id, zug: .7, dauer: 1.1, reihe: (p, i) => klemm((p[i] - a.x + r) / (2 * r), 0, 1) }); sortieren(s, start, z.eb.modell.von);
    z.text(T, name, a.tx, a.ty, { px: 16, gew: 800, aus: a.aus }); z.text(T, de(km), a.tx, a.ty + 18, { px: 15, aus: a.aus, farbe: hex(z.w.leise) }); teil(s, z.eb.schrift, T, { id, zug: .3, dauer: .9 });
    const b = 44, tx = a.aus === 'mitte' ? a.tx : a.aus === 'links' ? a.tx + b : a.tx - b;
    z.treffer.push({ id, name, wert: de(km) + ' km', info: info || `${de(km / 12756, { maximumFractionDigits: 1 })}-mal so breit wie die Erde.`, d: (X, Y) => (Math.abs(X - tx) < b && Y > a.ty - 3 && Y < a.ty + 38 ? 0 : Math.max(0, Math.hypot(X - a.x, Y - a.y) - r)) });
  }

  const L = (ms, ...z) => z.map((q) => [ms, q]), P = Object.fromEntries(PLANETEN.map((p) => [p.name, { mal: (z) => planet(z, p) }]));
  window.ANTWORTEN.push(
    {
      id: 'sonne', zeile: 'Frag etwas. Die Antwort zeichnet sich vor dir.', welt: 'weltraum', frage: 'Wie ist das Sonnensystem aufgebaut?', worte: ['sonnensystem', 'planet', 'sonne', 'weltall'], weiter: 'groesse',
      bild: { malen: titelSaturn },
      plan: [
        ...L(250, { kopf: { art: 'modell', titel: 'Das Sonnensystem', unter: 'Reihenfolge stimmt, Größen und Abstände nicht', kipp: -1.1, wiegen: .13 } }),
        ...L(0, { mal: anfang }), ...L(650, { mal: sonne }), ...L(0, { satz: 'Acht Planeten kreisen um die Sonne.' }),
        ...L(260, P.Merkur, P.Venus, P.Erde, P.Mars), ...L(0, { satz: 'Innen liegen vier kleine aus Gestein, außen vier große aus Gas und Eis.' }),
        ...L(260, { mal: guertel }), ...L(340, P.Jupiter, P.Saturn, P.Uranus, P.Neptun),
      ],
      mehr: {
        text: 'Merkur, Venus, Erde und Mars sind Gesteinsplaneten. Jupiter und Saturn bestehen vor allem aus Gas, Uranus und Neptun enthalten viel Eis. Die Lichtpunkte auf den Bahnen zeigen das Tempo: Innen geht es schnell, außen langsam. Vereinfacht sind Größen, Abstände und Bahnformen. Neptun ist hier kräftiger blau als in Wirklichkeit.',
        kopf: 'Dauer einer Runde um die Sonne', werte: PLANETEN.map((p) => [p.name, p.wert]), quelle: ['NASA Planetary Fact Sheet', 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/'],
      },
    },
    {
      id: 'groesse', folge: true, welt: 'weltraum', frage: 'Wie groß sind die Planeten im Vergleich?', worte: ['planeten im vergleich', 'größte planet', 'groß sind die planeten'], weiter: 'sonne',
      plan: [
        ...L(250, { kopf: { art: 'groessen', titel: 'Planeten im Vergleich', unter: 'Echtes Größenverhältnis, Breite in Kilometern' } }),
        ...L(600, { mal: sonnenrand }), ...L(380, ...GROESSEN.map((g) => ({ mal: (z) => vergleich(z, g) }))),
        ...L(300, { satz: 'Jupiter ist gut elfmal so breit wie die Erde.' }, { satz: 'Links siehst du den Rand der Sonne. Ganz passt sie nicht ins Bild.' }),
      ],
      mehr: {
        text: 'Alles ist im selben Maßstab gezeichnet, auch die Saturnringe und der Rand der Sonne. Die Werte gelten am Äquator. Große Planeten drehen sich so schnell, dass sie dort etwas dicker sind als an den Polen. Die Abstände stimmen nicht, und Neptun ist hier kräftiger blau als in Wirklichkeit.',
        kopf: 'Breite am Äquator', werte: [['Sonne', de(SONNE_KM) + ' km'], ...GROESSEN.map((g) => [g[0], de(g[1]) + ' km'])], quelle: ['NASA Planetary Fact Sheet', 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/'],
      },
    },
  );
})();
