/* Thema bevoelkerung. Nur diese Datei gehört dem Thema; Regeln in ../../THEMA.md
   Bildidee: Jeder Punkt ist eine feste Zahl Menschen (1 Punkt = 1 Million).
   Start: Menschen rund um die Erde. Wachstum: ein Stadion, das sich Reihe für Reihe füllt.
   Länder: Umrisse, deren Fläche der Einwohnerzahl entspricht. */
(() => {
  'use strict';
  const de = (n, o) => n.toLocaleString('de-DE', o);
  const UN = ['UN World Population Prospects 2024', 'https://population.un.org/wpp/'];
  const BLAU = [.106, .184, .584], ROT = [.875, .247, .157], TIEFROT = [.75, .14, .07], TINTE = [.078, .129, .353], LEISE = [.204, .263, .49];
  // Auf dunklem Grund leuchten dieselben Farben heller; die Listen behalten ihre Identität, weil andere Stellen sie halten
  const PAPIER = [BLAU, ROT, TIEFROT, TINTE, LEISE].map((f) => f.slice()), NACHT = [[.33, .56, 1], [1, .42, .34], [1, .5, .4], [.95, .96, 1], [.7, .76, .95]], altW = window.Zeichner.prototype.weltSetzen;
  window.Zeichner.prototype.weltSetzen = function (n) { const w = altW.call(this, n), Q = this.s.hell ? PAPIER : NACHT; [BLAU, ROT, TIEFROT, TINTE, LEISE].forEach((f, j) => { for (let q = 0; q < 3; q++) f[q] = Q[j][q]; }); return w; };
  const zufall = (n) => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };

  // Weltbevölkerung zur Jahresmitte in Millionen, 1950 bis 2024
  const MIO = [2493, 2537, 2584, 2634, 2686, 2740, 2795, 2853, 2911, 2966, 3015, 3065, 3123, 3193, 3264, 3335, 3404, 3473, 3545, 3619, 3695, 3770, 3845, 3921, 3996, 4071, 4144, 4218, 4292, 4369, 4448, 4529, 4613, 4697, 4782, 4869, 4958, 5050, 5142, 5234, 5328, 5419, 5506, 5592, 5676, 5759, 5842, 5925, 6007, 6089, 6172, 6255, 6338, 6420, 6503, 6587, 6671, 6757, 6844, 6933, 7022, 7111, 7201, 7292, 7382, 7470, 7559, 7646, 7730, 7811, 7887, 7954, 8021, 8092, 8162];
  const BIS = [1950, 1960, 1970, 1980, 1990, 2000, 2010, 2024];
  const mrd = (j, st = 1) => de(MIO[j - 1950] / 1000, { minimumFractionDigits: st, maximumFractionDigits: st });

  // ---------- Startmotiv: eine Menschenmenge im Druckraster ----------
  // Jede Figur besteht aus Ellipsoiden. Für jeden Rasterpunkt wird ein Sehstrahl verfolgt: Der vorderste Treffer gibt
  // Farbe und Schatten vor, der Schatten wird zur Punktgröße. So verdecken sich die Figuren richtig.
  let gemerkt = null;
  function menge(z) {
    const m = z.mass, kipp = -.62;
    if (!gemerkt || gemerkt.m !== m) gemerkt = { m, ...aufnahme(m, kipp) };
    z.s.teil(gemerkt.P, { spin: 1, zug: 1.5, dauer: .9, reihe: (p, q) => gemerkt.wann[q / 11] });
  }
  function aufnahme(m, kipp) {
    const M = 40, c = Math.cos(kipp), d = Math.sin(kipp), F = [], P = [], wann = [];
    const welt = (x, y, zz) => [x, c * y + d * zz, -d * y + c * zz];   // Bildschirm -> Modell
    for (let i = 0; i < M; i++) {
      const r = Math.sqrt((i + .5) / M) * .9 * m, w = i * 2.39996, x = Math.cos(w) * r, zz = Math.sin(w) * r, h = m * (.6 + .08 * zufall(i)), dreh = (zufall(i + 70) - .5) * 1.1, E = [], art = i % 7;
      const C = Math.cos(dreh), S = Math.sin(dreh), y0 = .2 * m;
      // Teil: Mitte quer/hoch, Halbmaße quer/hoch/tief, Neigung in der Körperebene
      const teil = (q, o, a, b, t, n = 0) => { const cn = Math.cos(n), sn = Math.sin(n); E.push({ p: [x + q * h * C, y0 - o * h, zz + q * h * S], A: [[cn * C / a / h, sn / a / h, cn * S / a / h], [-sn * C / b / h, cn / b / h, -sn * S / b / h], [-S / t / h, 0, C / t / h]] }); };
      teil(0, .885, .088, .105, .092);
      teil(0, .6, .135, .18, .085); teil(0, .7, .155, .065, .08); teil(0, .46, .105, .12, .08);
      teil(-.058, .23, .054, .25, .06); teil(.058, .23, .054, .25, .06);
      if (art === 2) teil(-.215, .86, .036, .17, .04, -.35); else teil(-.172, .53, .036, .185, .045, .1);
      if (art === 2 || art === 5) teil(.215, .86, .036, .17, .04, .35); else teil(.172, .53, .036, .185, .045, -.1);
      const u = [x, y0 - h * .55, zz], v = [u[0], c * u[1] - d * u[2], d * u[1] + c * u[2]], q = 1000 / (1000 - v[2]);
      F.push({ E, sx: v[0] * q, sy: v[1] * q, r: h * .68 * q, f: i < M * .305 ? BLAU : ROT, w: i / M });
    }
    const O = welt(0, 0, 1000), licht = welt(-.5, -.5, .85), LL = Math.hypot(...licht);
    for (const f of F) for (const e of f.E) { const o = O.map((v, k) => v - e.p[k]); e.l = e.A.map((v) => v[0] * o[0] + v[1] * o[1] + v[2] * o[2]); e.k = e.l[0] ** 2 + e.l[1] ** 2 + e.l[2] ** 2 - 1; e.a = e.A.flat(); }
    // Erst jede Figur für sich ins Raster legen und je Rasterpunkt den vordersten Treffer behalten
    const g = 2.8, B = Math.ceil(m * 1.12 / g), Z = Math.ceil(m * 1.1 / g * 2), breit = 2 * B + 1, n = breit * (2 * Z + 1);
    const T = new Float32Array(n).fill(9), wer = new Int16Array(n).fill(-1), NN = new Float32Array(n * 3);
    for (let f = 0; f < M; f++) { const q = F[f];
      for (let k = Math.max(-Z, Math.ceil((q.sy - q.r) / g * 2)); k <= Z && k * g / 2 < q.sy + q.r; k++) for (let i = Math.max(-B, Math.floor((q.sx - q.r) / g)); i <= B && i * g < q.sx + q.r; i++) {
        const sx = (i + (k & 1 ? .5 : 0)) * g, sy = k * g / 2, D0 = sx, D1 = c * sy - d * 1000, D2 = -d * sy - c * 1000, j = (k + Z) * breit + i + B;
        for (const e of q.E) { const a = e.a, l = e.l, g0 = a[0] * D0 + a[1] * D1 + a[2] * D2, g1 = a[3] * D0 + a[4] * D1 + a[5] * D2, g2 = a[6] * D0 + a[7] * D1 + a[8] * D2, A = g0 * g0 + g1 * g1 + g2 * g2, H = l[0] * g0 + l[1] * g1 + l[2] * g2, w = H * H - A * e.k;
          if (w < 0) continue; const s = (-H - Math.sqrt(w)) / A; if (s >= T[j]) continue;
          T[j] = s; wer[j] = f; const n0 = l[0] + g0 * s, n1 = l[1] + g1 * s, n2 = l[2] + g2 * s; for (let x = 0; x < 3; x++) NN[j * 3 + x] = a[x] * n0 + a[3 + x] * n1 + a[6 + x] * n2; }
      } }
    for (let k = 1 - Z; k < Z; k++) for (let i = 1 - B; i < B; i++) {
      const j = (k + Z) * breit + i + B, f = wer[j]; if (f < 0) continue;
      // Papierweiße Kontur, wo eine andere Figur davor steht
      const v = k & 1 ? 1 : 0, vor = (q) => wer[q] >= 0 && wer[q] !== f && T[q] < T[j] - .004; if (vor(j - breit - 1 + v) || vor(j - breit + v) || vor(j + breit - 1 + v) || vor(j + breit + v)) continue;
      const D = welt((i + (v ? .5 : 0)) * g, k * g / 2, -1000), N = [NN[j * 3], NN[j * 3 + 1], NN[j * 3 + 2]], hell = Math.max(0, (N[0] * licht[0] + N[1] * licht[1] + N[2] * licht[2]) / (Math.hypot(...N) * LL));
      P.push(O[0] + D[0] * T[j], O[1] + D[1] * T[j], O[2] + D[2] * T[j], 0, 0, 0, ...F[f].f, 1, g * (1 - .72 * Math.pow(hell, 1.15))); wann.push(F[f].w);
    }
    return { P, wann };
  }

  // ---------- Das Stadion ----------
  let wache;   // merkt, wenn die Infokarte zugeht, und füllt die Ränge wieder auf
  function stadion(z) {
    const S = z.st = { rang: [], strich: [], jahr: 2024, zahl: null }, s = z.s;
    z.art = 'linie';   // Ziehen liest ab
    const W = z.r - z.l, H = z.u - z.o;
    S.hs = Math.max(34, Math.min(62, H * .16)); S.y1 = z.u - 22; S.y0 = S.y1 - S.hs;
    const platz = S.y0 - 16 - z.o, R = S.R = W / 2 * .955, sin = Math.max(.42, Math.min(.785, platz / 2 / R * .985)), my = z.o + platz / 2 + R * .3 * sin;
    S.kipp = Math.asin(sin); s.kipp = -S.kipp; s.wiegen = .9;
    s.mitte = [s.mitte[0], s.mitte[1] + my]; z.verschieben(-my); z.o -= my; z.u -= my; S.y0 -= my; S.y1 -= my;
    S.h = R * .3 * Math.tan(S.kipp);
    S.r0 = R * (sin > .7 ? .375 : .4);
    const stufe = R * .016, g = (d) => { let q = S.r0 * S.r0; for (let i = 0; i < 8; i++) { const n = i ? MIO[BIS[i] - 1950] - MIO[BIS[i - 1] - 1950] : MIO[0], r = Math.sqrt(q); S.rang[i] = { n, a: r, b: Math.sqrt(q + n * d * d / Math.PI) }; q = (S.rang[i].b + stufe) ** 2; } return S.rang[7].b; };
    let lo = .5, hi = 8; for (let i = 0; i < 40; i++) { const d = (lo + hi) / 2; if (g(d) > R) hi = d; else lo = d; } S.d = lo;
    S.X = (j) => z.l + 3 + (j - 1950) / 74 * (W - 6); S.Y = (v) => S.y1 - v / 8162 * S.hs;
    const P = []; for (const j of [1950, 1975, 2000, 2024]) z.text(P, String(j), Math.max(z.l + 17, Math.min(z.r - 17, S.X(j))), S.y1 + 5, { px: 15, farbe: LEISE, aus: 'mitte' });
    s.teil(P, { zug: .4, reihe: (p, q) => (p[q] - z.l) / W });
    const id = s.naechste++;
    const ziel = { id, kurve: true, d: () => 0, werte: (X) => {
      const j = Math.max(1950, Math.min(2024, Math.round(1950 + (X - z.l - 3) / (W - 6) * 74))), f = MIO[j - 1950] / MIO[0];
      bis(z, j);
      return { name: String(j), wert: mrd(j, 2) + ' Milliarden Menschen', info: j === 1950 ? 'Alle blauen Punkte zusammen.' : `Das sind ${de(f, { maximumFractionDigits: 1, minimumFractionDigits: 1 })}-mal so viele wie 1950.`, ort: [S.X(j), S.Y(MIO[j - 1950])] };
    } };
    z.treffer.push(ziel);
    if (wache) wache.disconnect();
    wache = new MutationObserver(() => { if (z.st !== S || !z.treffer.includes(ziel)) { wache.disconnect(); return; } if (!document.querySelector('#lupe').classList.contains('an')) bis(z, 2024); });
    wache.observe(document.querySelector('#lupe'), { attributes: true, attributeFilter: ['class'] });
  }
  function rang(z, i) {
    const S = z.st, q = S.rang[i], P = [], T = [], c = i ? ROT : BLAU, reihen = Math.max(1, Math.round((q.b - q.a) / S.d));
    let summe = 0; const rad = []; for (let k = 0; k < reihen; k++) { const r = q.a + (k + .5) * (q.b - q.a) / reihen; rad.push(r); summe += r; }
    const hoehe = (r) => -S.h * Math.pow(Math.max(0, (r - S.r0) / (S.R - S.r0)), 1.15);
    let weg = 0, n = 0, vor = i ? MIO[BIS[i - 1] - 1950] : 0; const B = 14, gang = S.d * 1.15;
    rad.forEach((r, k) => {
      weg += r; const bis = Math.round(q.n * weg / summe), m = bis - n; n = bis;
      for (let e = 0; e < m; e++) {
        const u = (e + .5 * (k & 1) + .25) / m * B, b = Math.floor(u), luft = gang / r, w = (b * 6.28318 / B) + luft / 2 + (u - b) * (6.28318 / B - luft);
        const y = hoehe(r), gr = S.d * (.98 - .24 * k / Math.max(1, reihen - 1));
        P.push(Math.cos(w) * r, y, Math.sin(w) * r, 0, 0, 0, ...c, 1, gr);
        T.push(1950 + (i ? jahrVon(vor + bis - m + e + 1) : 0));
      }
    });
    const id = z.s.naechste++, t = z.s.teil(P, { id, spin: 1, zug: i ? .25 : .7, dauer: 1, reihe: (p, o) => (Math.hypot(p[o], p[o + 2]) - q.a) / (q.b - q.a || 1) });
    S.punkte = (S.punkte || []).concat(t.liste.map((l, k) => [l, T[k]]));
    const Q = [], J = []; for (let j = i ? BIS[i - 1] + 1 : 1950; j <= BIS[i]; j++) { const x = S.X(j); for (let y = S.y1; y > S.Y(MIO[j - 1950]); y -= 1.3) { Q.push(x, y, 0, 0, 0, 0, ...(y < S.Y(MIO[0]) ? ROT : BLAU), 1, Math.min(3, (z.r - z.l) / 118)); J.push(j); } }
    const st = z.s.teil(Q, { zug: .3, dauer: .7, reihe: (p, o) => (S.y1 - p[o + 1]) / S.hs }); S.punkte = S.punkte.concat(st.liste.map((l, k) => [l, J[k]]));
    zahl(z, BIS[i]);
  }
  const jahrVon = (m) => { const k = MIO.findIndex((v) => v >= m); return k < 0 ? 74 : k; };
  function zahl(z, j) {
    const S = z.st, t = mrd(j), s = z.s; if (S.zahl && S.zahl.t === t && S.zahl.j === j) return;
    if (S.zahl) for (const i of S.zahl.liste) { s.alsStaub(i, 0, .35); s.d[4][i * 4 + 3] = 0; s.frei.unshift(i); }
    // 1950 in Blau, danach in Rot, passend zu den Rängen
    const P = [], hoch = S.r0 * 2 * Math.sin(S.kipp), px = Math.min(54, hoch * .5, S.r0 * .86), eng = hoch < 88, farbe = j === 1950 ? BLAU : TIEFROT, y = -(px * .98 + (eng ? 14 : 36)) / 2 - px * .12;
    z.text(P, t, 0, y, { px, gew: 800, farbe, aus: 'mitte' });
    z.text(P, 'Milliarden', 0, y + px * 1.04, { px: eng ? 15 : 16, gew: 800, farbe, aus: 'mitte' });
    if (!eng) z.text(P, String(j), 0, y + px * 1.04 + 19, { px: 16, farbe: LEISE, aus: 'mitte' });
    S.zahl = { t, j, liste: s.teil(P, { dauer: .4 }).liste };
  }
  function bis(z, j) {
    const S = z.st; if (S.jahr === j) return; S.jahr = j;
    const Cb = z.s.d[4]; for (const [i, w] of S.punkte) Cb[i * 4 + 3] = w <= j ? 1 : .13;
    zahl(z, j); z.s.dirty = true;
  }

  // ---------- Länder, so groß wie ihre Einwohnerzahl ----------
  // Umrisse vereinfacht aus github.com/johan/world.geo.json, Länge und Breite in Zehntelgrad
  const UMRISS = {
    IND: '778 355 789 343 788 335 792 330 792 325 785 326 787 315 811 302 805 297 801 288 833 274 847 272 853 267 881 264 881 279 887 281 888 271 897 267 920 268 921 275 917 278 925 279 946 293 954 290 961 295 966 288 962 284 973 283 974 279 971 277 971 271 964 273 951 266 952 260 941 239 933 241 932 223 927 220 921 236 919 236 917 230 912 235 924 250 899 253 898 260 886 264 882 258 889 252 881 245 887 242 889 217 870 215 870 207 865 202 851 195 822 170 822 166 803 159 800 151 803 130 799 121 799 104 793 103 789 95 792 92 783 89 775 80 766 89 749 127 744 146 735 160 726 214 712 208 705 209 692 221 696 225 693 228 682 237 688 244 710 244 702 265 695 269 706 280 718 279 744 310 744 317 753 323 745 328 737 343 742 347 769 347',
    CHN: '1103 187 1095 182 1087 185 1086 194 1108 201 1110 197/1277 498 1294 494 1306 487 1310 478 1350 485 1338 461 1331 451 1310 450 1311 429 1306 429 1306 424 1300 430 1296 424 1281 420 1282 415 1269 418 1243 399 1211 389 1222 404 1216 409 1175 387 1197 372 1208 379 1224 375 1225 369 1211 367 1192 349 1202 344 1219 317 1219 309 1213 307 1221 298 1217 282 1211 281 1187 245 1159 228 1142 222 1138 225 1108 214 1104 203 1099 203 1099 214 1070 218 1066 222 1067 228 1053 234 1017 223 1018 212 1013 212 1012 218 1004 216 992 221 995 229 989 231 987 241 976 239 977 251 987 259 987 275 979 283 962 284 966 288 961 295 954 290 946 293 925 279 900 283 888 273 887 281 858 282 823 301 797 309 787 315 785 326 792 325 789 343 778 355 762 359 750 374 749 384 739 385 737 394 748 404 765 404 769 411 801 421 802 429 809 432 800 449 825 455 832 473 852 470 857 475 858 485 878 493 880 486 903 477 910 469 906 457 909 453 953 442 963 427 1008 427 1050 416 1104 429 1118 437 1113 445 1119 451 1135 448 1174 467 1197 467 1198 470 1181 481 1157 477 1155 481 1167 499 1179 495 1193 501 1207 520 1207 525 1202 528 1210 533 1236 535 1259 528',
    USA: '-948 494 -943 487 -916 481 -884 483 -841 465 -826 453 -821 436 -831 421 -827 417 -789 429 -792 435 -787 436 -768 436 -749 450 -715 450 -707 455 -692 474 -678 471 -678 457 -670 448 -701 437 -708 423 -700 416 -737 409 -719 409 -740 408 -749 389 -755 395 -751 384 -759 372 -757 379 -763 392 -763 381 -770 382 -763 379 -757 356 -791 335 -813 314 -813 300 -801 269 -807 251 -827 275 -829 291 -841 301 -851 296 -864 304 -892 303 -896 302 -894 292 -932 298 -947 295 -971 278 -971 259 -975 258 -990 264 -1010 294 -1025 298 -1031 290 -1039 293 -1065 318 -1110 313 -1147 327 -1171 325 -1185 340 -1206 346 -1244 403 -1245 428 -1239 455 -1247 482 -1231 480 -1226 471 -1228 490 -952 490',
    IDN: '1207 -102 1203 -103 1190 -96 1199 -94 1208 -100/1244 -101 1236 -104 1236 -99 1240 -93 1250 -89 1251 -94/1179 -81 1183 -84 1189 -83 1191 -87 1167 -90 1171 -85 1176 -84/1229 -81 1228 -86 1213 -89 1199 -88 1199 -84 1207 -82 1213 -85/1086 -68 1105 -69 1108 -65 1126 -69 1130 -76 1145 -78 1157 -84 1146 -88 1135 -83 1115 -83 1087 -76 1083 -78 1065 -74 1063 -69 1054 -69 1061 -59 1073 -60 1085 -64/1347 -62 1342 -69 1341 -61 1345 -54/1272 -35 1269 -38 1262 -36 1260 -32 1270 -31/1305 -31 1308 -39 1300 -34 1279 -34 1281 -28 1294 -28/1341 -12 1344 -28 1355 -34 1363 -23 1374 -17 1383 -17 1399 -24 1410 -26 1410 -91 1401 -83 1391 -81 1389 -84 1376 -84 1380 -76 1387 -73 1379 -54 1360 -45 1352 -45 1337 -35 1334 -40 1330 -41 1328 -33 1320 -28 1331 -25 1338 -25 1337 -22 1322 -22 1318 -16 1309 -14 1305 -9 1319 -7 1324 -4 1340 -8/1252 14 1244 4 1237 2 1227 4 1202 2 1200 -5 1209 -14 1215 -10 1233 -6 1233 -11 1228 -9 1224 -15 1215 -19 1225 -32 1223 -35 1232 -47 1232 -53 1226 -56 1222 -53 1227 -45 1217 -49 1215 -46 1216 -42 1209 -36 1210 -26 1203 -29 1204 -55 1198 -57 1194 -54 1197 -45 1195 -35 1191 -35 1188 -28 1192 -21 1200 6 1209 13 1229 9 1241 9 1251 16/1287 11 1286 3 1281 4 1280 -3 1284 -8 1281 -9 1277 -3 1274 10 1276 18 1279 22 1280 16 1286 15/1179 18 1190 9 1178 8 1175 1 1175 -8 1166 -15 1161 -40 1160 -37 1149 -41 1145 -35 1138 -34 1133 -31 1121 -35 1117 -30 1102 -29 1101 -16 1096 -13 1091 -5 1091 13 1097 20 1098 13 1105 8 1118 9 1124 14 1129 15 1138 12 1146 14 1159 43 1179 41 1173 32 1180 23/1058 -59 1047 -59 1026 -42 1014 -28 1001 -7 993 2 986 18 977 25 972 33 954 50 953 55 975 52 1006 21 1017 21 1031 6 1038 1 1034 -7 1044 -11 1049 -23 1056 -24 1061 -31',
    PAK: '752 371 759 367 762 359 778 355 769 347 742 347 737 343 745 328 753 323 744 317 744 310 718 279 706 280 695 269 702 265 710 244 688 244 682 237 674 239 664 254 615 251 619 262 633 268 632 272 628 274 627 283 618 287 609 298 625 293 650 295 663 299 664 307 669 313 693 319 693 325 697 331 703 334 699 340 709 340 716 352 713 361 718 365',
  };
  const LAND = [
    { k: 'IND', name: 'Indien', n: 1451, c: ROT }, { k: 'CHN', name: 'China', n: 1419, c: BLAU }, { k: 'USA', name: 'USA', n: 345, c: BLAU },
    { k: 'IDN', name: 'Indonesien', n: 283, c: BLAU }, { k: 'PAK', name: 'Pakistan', n: 251, c: BLAU },
  ];
  const form = {};
  // Genau n Punkte im gleichen Abstand, deshalb ist die Fläche im richtigen Verhältnis. Ergebnis in Einheiten des Punktabstands.
  function punkte(k, n) {
    if (form[k]) return form[k];
    const R = UMRISS[k].split('/').map((t) => { const a = t.split(' ').map((v) => v / 10), r = []; for (let i = 0; i < a.length; i += 2) r.push([a[i], a[i + 1]]); return r; }), g = Math.PI / 180;
    const alle = R.flat(), mi = (d) => (Math.min(...alle.map((p) => p[d])) + Math.max(...alle.map((p) => p[d]))) / 2 * g, l0 = mi(0), b0 = mi(1);
    const P = R.map((r) => r.map(([l, b]) => { l = l * g - l0; b *= g; const q = Math.sqrt(2 / (1 + Math.sin(b0) * Math.sin(b) + Math.cos(b0) * Math.cos(b) * Math.cos(l))); return [q * Math.cos(b) * Math.sin(l), -q * (Math.cos(b0) * Math.sin(b) - Math.sin(b0) * Math.cos(b) * Math.cos(l))]; }));   // flächentreu
    const f = P.flat(), x0 = Math.min(...f.map((p) => p[0])), x1 = Math.max(...f.map((p) => p[0])), y0 = Math.min(...f.map((p) => p[1])), y1 = Math.max(...f.map((p) => p[1]));
    const drin = (x, y) => P.some((r) => { let w = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) w = !w; return w; });
    const rand = (x, y) => { let d = 9; for (const r of P) for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[j], b = r[i], vx = b[0] - a[0], vy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * vx + (y - a[1]) * vy) / (vx * vx + vy * vy || 1))); d = Math.min(d, Math.hypot(x - a[0] - t * vx, y - a[1] - t * vy)); } return d; };
    const raster = (e) => { const L = []; let z = 0; for (let y = y0 + e * .43; y < y1; y += e * .866, z++) for (let x = x0 + (z & 1 ? e * .75 : e * .25); x < x1; x += e) if (drin(x, y)) L.push([x, y]); return L; };
    let lo = (x1 - x0) / 120, hi = (x1 - x0) / 8, L; for (let i = 0; i < 22; i++) { const e = (lo + hi) / 2; if (raster(e).length >= n) lo = e; else hi = e; }
    L = raster(lo).map((p) => [...p, rand(...p)]).sort((a, b) => b[2] - a[2]).slice(0, n);
    return (form[k] = { L: L.map((p) => [(p[0] - x0) / lo, (p[1] - y0) / lo, p[2] / lo]), b: (x1 - x0) / lo, h: (y1 - y0) / lo });
  }
  function laenderAnfang(z) {
    const W = z.r - z.l, H = z.u - z.o, F = Object.fromEntries(LAND.map((l) => [l.k, punkte(l.k, l.n)]));
    const hoch = H / W > .9, s = hoch ? Math.min(W / 98, (H - 4) / 106) : Math.min(W / 150, H / 72);
    const K = z.kt = { s, F, ort: {} }, setze = (k, x, y, tx, ty, aus) => { K.ort[k] = { x, y, tx, ty, aus }; };
    const b = (k) => F[k].b * s, h = (k) => F[k].h * s;
    if (hoch) {
      const o = z.o + Math.max(0, (H - s * 106) * .4);
      setze('USA', z.l, o, z.l, o + h('USA') + 4, 'links');
      setze('CHN', z.r - b('CHN'), o, z.r - b('CHN') + 2, o + s * 35.3, 'links');
      setze('IND', z.l + s * 3.6, o + s * 35, z.l, o + s * 87, 'links');
      setze('PAK', z.r - b('PAK') - s * 2, o + s * 48.5, z.r - b('PAK') - s * 2.5, o + s * 66.5, 'rechts');
      setze('IDN', z.r - b('IDN'), o + s * 106 - h('IDN'), z.r, o + s * 84.5 - 38, 'rechts');
    } else {
      const o = z.o - 6, u = z.u - 16;
      setze('IND', z.l, o, z.l, o + s * 62, 'links'); setze('CHN', z.l + s * 64, o, z.l + s * 73, o + s * 41.6, 'links');
      setze('USA', z.r - b('USA'), o, z.r, o + h('USA') + 1, 'rechts'); setze('PAK', z.r - b('PAK'), o + s * 17.5 + 43, z.r, o + s * 41.2 + 44, 'rechts');
      setze('IDN', z.l + s * 50, u - h('IDN'), z.l + s * 31, u - h('IDN') - 38, 'links');
    }
  }
  function land(z, l) {
    const K = z.kt, f = K.F[l.k], o = K.ort[l.k], s = K.s, P = [], id = z.s.naechste++;
    const L = f.L, gr = Math.max(...L.map((p) => p[2]));
    for (const p of L) { const x = o.x + p[0] * s, y = o.y + p[1] * s, d = .66 + .3 * (1 - Math.min(1, p[2] / Math.min(7, gr))); P.push(x, y, 0, 0, 0, 0, ...l.c, 1, s * d); }
    const mx = o.x + f.b * s / 2, my = o.y + f.h * s / 2;
    z.s.teil(P, { id, zug: .35 + l.n / 1800, dauer: 1.1, reihe: (p, q) => Math.min(1, Math.hypot(p[q] - mx, p[q + 1] - my) / (f.b * s * .6)) });
    const T = []; z.text(T, l.name, o.tx, o.ty, { px: 17, gew: 800, aus: o.aus, farbe: l.c === ROT ? TIEFROT : TINTE }); z.text(T, de(l.n) + ' Mio.', o.tx, o.ty + 19, { px: 15, aus: o.aus, farbe: TINTE });
    z.s.teil(T, { id, zug: .2, dauer: .8 });
    const pt = L.filter((_, i) => i % 3 === 0).map((p) => [o.x + p[0] * s, o.y + p[1] * s]), anteil = l.n / 8162 * 100;
    z.treffer.push({ id, name: l.name, wert: de(l.n) + ' Millionen Menschen', info: `${de(l.n)} Punkte. Das sind ${de(anteil, { maximumFractionDigits: 0 })} % aller Menschen.`, d: (X, Y) => {
      const a = o.aus === 'rechts' ? -1 : 0; if (X > o.tx + a * 86 - 6 && X < o.tx + (a + 1) * 86 + 6 && Y > o.ty - 4 && Y < o.ty + 40) return 8;   // ein Landpunkt direkt unter dem Finger gewinnt
      let d = 1e9; for (const p of pt) d = Math.min(d, Math.hypot(X - p[0], Y - p[1])); return d; } });
  }

  window.ANTWORTEN.push(
    {
      id: 'welt', zeile: 'Aus Zahlen werden Menschen.', welt: 'halbton', frage: 'Wie ist die Weltbevölkerung gewachsen?', worte: ['weltbevölkerung', 'bevölkerung', 'menschen gibt'], weiter: 'laender',
      bild: { malen: menge, halt: [.26, .24], kipp: -.62, wiegen: .07, hoch: .95, breit: 1.02 },
      hinweis: 'Zieh den Finger durch die Jahre',
      plan: [
        [300, { kopf: { art: 'menge', titel: 'Aus 2,5 wurden 8,2 Milliarden', unter: 'Jeder Punkt steht für 1 Million Menschen' } }],
        [200, { mal: stadion }],
        ...BIS.map((_, i) => [i ? 420 : 1100, { mal: (z) => rang(z, i) }]),
        [300, { satz: 'Blau: so viele Menschen gab es 1950.' }], [300, { satz: 'Rot: so viele sind es heute mehr.' }],
        [300, { satz: 'Zuletzt kam etwa alle zwölf Jahre eine Milliarde dazu.' }],
      ],
      mehr: { text: 'Im Stadion sitzen 8.162 Punkte. Jeder neue Rang ist ein Jahrzehnt, der letzte reicht von 2010 bis 2024. Die Striche darunter zeigen jedes Jahr einzeln. Blau und Rot zeigen nur Mengen: Viele Menschen von 1950 leben heute nicht mehr.', kopf: 'Menschen auf der Welt', werte: BIS.map((j) => [String(j), mrd(j) + ' Mrd.']), quelle: UN },
    },
    {
      id: 'laender', folge: true, welt: 'halbton', frage: 'Und wo leben die meisten Menschen?', worte: ['meisten menschen', 'größten länder', 'einwohner'], weiter: 'welt',
      hinweis: 'Tippe auf ein Land',
      plan: [
        [300, { kopf: { art: 'menge', titel: 'Hier leben die meisten Menschen', unter: 'Jeder Punkt steht für 1 Million Menschen' } }],
        [100, { mal: laenderAnfang }],
        ...LAND.map((l, i) => [i < 2 ? 900 : 450, { mal: (z) => land(z, l) }]),
        [300, { satz: 'Jedes Land ist so groß gezeichnet wie seine Einwohnerzahl.' }], [300, { satz: 'In Indien und China lebt mehr als ein Drittel aller Menschen.' }],
      ],
      mehr: { text: 'Nicht die Landfläche zählt hier, sondern die Zahl der Menschen. Die Umrisse sind vereinfacht, die USA sind ohne Alaska und Hawaii gezeichnet, aber mit allen Einwohnern gezählt. China steht ohne Hongkong, Macau und Taiwan, die die UN getrennt zählt. Geschätzte Werte zur Jahresmitte 2024.', kopf: 'Einwohner 2024', werte: LAND.map((l) => [l.name, de(l.n) + ' Mio.']), quelle: UN },
    },
  );
})();
