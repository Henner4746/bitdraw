/* Thema mathe. Nur diese Datei gehört dem Thema; Regeln in ../../THEMA.md
   Bildidee: Der Satz des Pythagoras als Zählbeweis. Das Quadrat über a besteht aus 400 Punkten. Dieselben 400 Punkte
   fliegen los und füllen die beiden anderen Quadrate: 100 das über a/2, 300 das über h. Also h² = ¾ · a². */
(() => {
  'use strict';
  const { scheibe, misch, hex } = window.MATHE, H = Math.sqrt(3) / 2, TAU = Math.PI * 2;
  const GOLD = '#d99400';   // Füllung zu a/2; die Schrift nimmt den dunkleren Ton 3, damit sie lesbar bleibt

  // Plätze der Punkte in Modellmaßen (a = 1, Ursprung am Fuß der Höhe, y nach oben)
  const C = [0, H], B = [.5, 0], N = [H, .5], R = [.5, -H];   // Spitze, rechte Ecke, Richtung nach außen, Richtung die Seite hinab
  const PLATZ = { a: [], halb: [], h: [] };
  // Quadrat über a: vier Viertel zu je 10 × 10. Das Viertel unten außen wandert zu (a/2)²
  for (let i = 0; i < 20; i++) for (let j = 0; j < 20; j++) { const u = (i + .5) / 20, v = (j + .5) / 20; PLATZ.a.push({ p: [C[0] + R[0] * u + N[0] * v, C[1] + R[1] * u + N[1] * v], gold: i >= 10 && j >= 10, u, v }); }
  for (let i = 0; i < 10; i++) for (let j = 0; j < 10; j++) PLATZ.halb.push([(i + .5) / 20, -(j + .5) / 20]);
  // 300 Punkte im Quadrat über h: 20 Reihen zu 15, jede zweite versetzt
  for (let j = 0; j < 20; j++) for (let i = 0; i < 15; i++) PLATZ.h.push([-H * (i + (j & 1 ? .25 : .75)) / 15, H * (j + .5) / 20]);
  const ECKEN = { a: [B, C, [N[0], H + N[1]], [B[0] + N[0], N[1]]], halb: [[0, 0], [.5, 0], [.5, -.5], [0, -.5]], h: [[0, 0], C, [-H, H], [-H, 0]] };

  // Ein Punkt: eine volle Scheibe, dazu n kleine Teilchen, die beim Flug als Staub mitziehen und am Ziel darunter verschwinden. glanz: heller Fleck
  function perle(P, x, y, z, r, c, n, glanz) { const f = (dx, dy, g, q = c) => P.push(x + dx, y + dy, z, 0, 0, 0, ...q, 1, g); for (let i = 0; i < n; i++) { const w = i * 2.39996 + x; f(Math.cos(w) * r * .4, Math.sin(w) * r * .4, r * .9); } f(0, 0, r * 2.1); if (glanz) f(-r * .3, -r * .34, r * .62, glanz); }
  const reihum = (A, f) => A.slice().sort((p, q) => f(p) - f(q));
  const goldene = PLATZ.a.filter((q) => q.gold), rote = PLATZ.a.filter((q) => !q.gold);
  // Wer fliegt wohin: beide Seiten gleich sortiert, so bleibt der Schwarm geordnet
  const zielGold = reihum(PLATZ.halb, (p) => p[1] * 100 - p[0]), vonGold = reihum(goldene, (q) => q.p[1] * 100 - q.p[0]);
  const zielRot = reihum(PLATZ.h, (p) => p[0] * 100 + p[1]), vonRot = reihum(rote, (q) => q.p[0] * 100 + q.p[1]);

  // ---------- Startmotiv: dieselbe Figur, leicht gekippt im Raum ----------
  function startbild(z) {
    const m = z.mass, s = z.s, marke = z.treffer, mx = .25, my = .433, G = (p, t = 0) => [(p[0] - mx) * m, -(p[1] - my) * m, t], tinte = hex(z.w.tinte), blau = z.ton(0), rot = z.ton(1), gold = hex(GOLD), hell = z.papier();
    const linie = (P, pts, c, dick, t = 0) => { for (let i = 0; i < pts.length - 1; i++) { const [a, b] = [G(pts[i], t), G(pts[i + 1], t)], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / (dick * .25)); for (let k = 0; k <= n; k++) P.push(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n, a[2], 0, 0, 0, ...c, 1, dick); } };
    s.yaw = -.42; const T = 20, rahmen = (e, c, w) => { const P = [], r = [...e, e[0]]; linie(P, r, c, 2.6, T); const Q = []; linie(Q, r, misch(hell, c, .45), 1.8, -T); for (const q of e) for (let k = 0; k <= 16; k++) Q.push(...G(q, -T + 2 * T * k / 16), 0, 0, 0, ...misch(hell, c, .45), 1, 1.8); z.setze(Q, { spin: 1, ebene: 0, zug: .8, dauer: 1, warten: w }); z.setze(P, { spin: 1, ebene: 1, zug: .8, dauer: 1, warten: w }); };
    const D = []; linie(D, [[-.5, 0], C], tinte, 3.4); linie(D, [[-.5, 0], [0, 0]], tinte, 3.4); z.setze(D, { spin: 1, ebene: 2, zug: .5, dauer: 1 });
    for (const [pts, c] of [[[C, B], blau], [[C, [0, 0]], rot], [[[0, 0], B], gold]]) { const P = []; linie(P, pts, c, 6); z.setze(P, { spin: 1, ebene: 2, zug: .6, dauer: 1, warten: .3 }); }
    rahmen(ECKEN.a, blau, .5); rahmen(ECKEN.h, rot, .7); rahmen(ECKEN.halb, gold, .9);
    // Jeder Platz hat drei Perlen hintereinander, so bekommt das Quadrat Tiefe
    const schicht = [-14, 0, 14], r = m * .0192, leer = [], voll = (liste, c) => { const P = []; for (const t of schicht) for (const q of liste) perle(P, ...G(q.p || q, t), r, misch(hell, c, t < 0 ? .45 : t ? 1 : .7), t > 0 ? 5 : 3, t > 0 ? misch(c, [1, 1, 1], .55) : null); return P; };
    const A1 = voll(vonGold, blau), A2 = voll(vonRot, blau), Z1 = voll(zielGold, gold), Z2 = voll(zielRot, rot);
    for (const q of PLATZ.a) leer.push(...G(q.p, 0), 0, 0, 0, ...misch(hell, q.gold ? gold : rot, .5), 1, 2.4); z.setze(leer, { spin: 1, ebene: 0, dauer: 1, warten: 1 });
    const x0 = (P, q) => Math.max(0, Math.min(1, P[q] / m * .45 + .5)), L1 = z.setze(A1, { spin: 1, ebene: 1, zug: .9, dauer: 1.1, warten: .7, reihe: x0 }).liste, L2 = z.setze(A2, { spin: 1, ebene: 1, zug: .9, dauer: 1.1, warten: .7, reihe: x0 }).liste;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { z.umziehen(L1, Z1, { spin: 1 }); z.umziehen(L2, Z2, { spin: 1 }); return; }
    let hin = true; const nachOrt = (P, q, t) => (t * 3) % 1, fliegen = () => { if (z.treffer !== marke) return; z.umziehen(L1, hin ? Z1 : A1, { spin: 1, dauer: 1.5, reihe: nachOrt }); z.umziehen(L2, hin ? Z2 : A2, { spin: 1, zug: 2.2, dauer: 1.5, reihe: nachOrt }); hin = !hin; setTimeout(fliegen, hin ? 4600 : 6200); };
    setTimeout(fliegen, 3000);
  }

  // ---------- Antwort ----------
  const a = { t: 'a', ton: 0 }, h = { t: 'h', ton: 1 }, hq = { in: { hoch: [h, '2'] }, ton: 1, n: 'h' }, aq = { in: { hoch: [a, '2'] }, ton: 0, n: 'a' };
  const ZEILEN = [
    { ganzeZeile: [{ ...hq, slot: 'h' }, '+', { in: { hoch: [{ klammer: { bruch: ['a', '2'] } }, '2'] }, ton: 3, n: 'halb', slot: 'halb' }, '=', { ...aq, slot: 'a' }], name: 'Satz des Pythagoras', klar: 'h² + (a/2)² = a²', info: 'Gilt in jedem Dreieck mit rechtem Winkel: Die beiden kleineren Quadrate sind zusammen so groß wie das größte.' },
    { ganzeZeile: [hq, '=', aq, '−', { in: { bruch: [{ hoch: ['a', '2'] }, '4'] }, ton: 3, n: 'halb' }, '=', { in: [{ bruch: ['3', '4'] }, { hoch: ['a', '2'] }], ton: 1, n: 'rest' }], name: 'Nach h² umstellen', klar: 'h² = a² − a²/4 = ¾ · a²', info: 'Von den 400 Punkten gehören 100 zu a/2. Es bleiben 300, also drei Viertel.' },
    { ergebnis: true, ganz: [{ in: 'h', ton: 1 }, '=', { in: [{ bruch: ['1', '2'] }, { in: 'a', ton: 0 }, '·', { wurzel: '3' }] }], kleiner: 1.2, name: 'Ergebnis', klar: 'h = ½ · a · √3', info: 'Auf beiden Seiten die Wurzel ziehen: Die Wurzel aus ¾ ist ½ · √3, das sind rund 0,87.' },
  ].map(({ ganzeZeile, ...q }) => (ganzeZeile ? { ...q, ganz: ganzeZeile, kleiner: 1 } : q));

  const figur = {
    anfang(z) {
      const Hh = z.u - z.o, eng = Hh < 300, unten = z.u, min = eng ? 138 : 236; z.stapelAnfang(ZEILEN, z.o + min + 8, unten, 28, 19); const S = z.stapel;
      const hoch = S.oben - z.o - 14, m = Math.min((z.r - z.l) / (H + .5 + H + .02), hoch / (H + 1.0)), cy = z.o + hoch / 2;
      z.G = (p) => [(p[0] - .25) * m, cy - (p[1] - .433) * m]; z.gm = m; z.teile = {}; z.perlen = {}; z.mitglieder = {};
    },
    linie(z, name, von, nach, c, dick, o = {}) { const P = []; z.strich(P, z.G(von), z.G(nach), c, dick); const q = z.setze(P, { ebene: 2, zug: .6, dauer: .8, ...o }); (z.mitglieder[name] = z.mitglieder[name] || []).push(q.liste); (z.teile[name] = z.teile[name] || []).push(...P); return q; },
    wort(z, name, text, p, ton, o = {}) { const G = [], s = z.satz(text, o.px || 19, z.farbeOder(ton)), [x, y] = z.G(p), b = o.aus === 'rechts' ? s.b : o.aus === 'mitte' ? s.b / 2 : 0; s.mal(G, x - b + (o.dx || 0), y + (o.dy || 0)); const P = G.flatMap((g) => g.P), q = z.setze(P, { ebene: 3, zug: .1, dauer: .8, aus: o.aus2, warten: o.warten }); (z.mitglieder[name] = z.mitglieder[name] || []).push(q.liste); return P; },
    quadrat(z, name, ton, warten) { const e = ECKEN[name], farbe = name === 'halb' ? hex(GOLD) : z.ton(ton); for (let i = 1; i < 4; i++) { const P = [], S = []; z.strich(P, z.G(e[i]), z.G(e[(i + 1) % 4]), farbe, 1.8); z.strich(S, z.G(e[0]), z.G(e[1]), farbe, 1.8); (z.mitglieder[name] = z.mitglieder[name] || []).push(z.setze(P, { ebene: 2, zug: .4, dauer: .9, aus: S, warten }).liste); }},
    perlen(z, liste, c, r, n) { const P = []; for (const q of liste) { const g = z.G(q.p || q); perle(P, g[0], g[1], 0, r, c, n); } return P; },
  };
  const drinVieleck = (E, X, Y) => { let d = false; for (let i = 0, j = E.length - 1; i < E.length; j = i++) if (E[i][1] > Y !== E[j][1] > Y && X < (E[j][0] - E[i][0]) * (Y - E[i][1]) / (E[j][1] - E[i][1]) + E[i][0]) d = !d; return d; };
  const tipp = (z, name, t) => { const E = ECKEN[name].map(z.G); z.antippbar({ ...t, teile: () => [...(z.mitglieder[name] || []), ...(z.stapel.zeilen || []).flatMap((q) => (q.G || []).filter((g) => g.n === name || (name === 'h' && g.n === 'rest')).map((g) => g.liste))], d: (X, Y) => (drinVieleck(E, X, Y) ? 12 : 999) }); };
  const seite = (z, name, t, p, ton) => { if (z.gm > 90) figur.wort(z, name, t, p, ton, { px: 17 }); };
  const mal = (ms, f) => [ms, { mal: f }];

  const plan = [
    [500, { kopf: { art: 'mathe', titel: '', worte: 'Die Höhe im gleichseitigen Dreieck' } }],
    mal(700, (z) => { figur.anfang(z); const t = z.farbeOder(null); figur.linie(z, 'rand', [-.5, 0], [0, H], t, 2.8); figur.linie(z, 'a', [0, H], [.5, 0], z.ton(0), 3.4); figur.linie(z, 'rand', [.5, 0], [-.5, 0], t, 2.8); seite(z, 'a', 'a', [.185, .2], 0); }),
    mal(800, (z) => {
      figur.linie(z, 'h', [0, H], [0, 0], z.ton(1), 3.4); seite(z, 'h', 'h', [.045, .4], 1); const P = [], [x, y] = z.G([0, 0]), r = Math.max(6, z.gm * .075), c = z.farbeOder(null); z.strich(P, [x + r, y], [x + r, y - r], c, 1.6); z.strich(P, [x + r, y - r], [x, y - r], c, 1.6); const { liste } = z.setze(P, { zug: .3, dauer: .6, warten: .6 });
      z.antippbar({ name: 'Rechter Winkel', wert: '90°', info: 'Die Höhe steht senkrecht auf der Grundseite. Darum gilt hier der Satz des Pythagoras.', teile: () => [liste], d: (X, Y) => Math.hypot(X - x - r / 2, Y - y + r / 2) * 1.4 });
    }),
    [200, { satz: 'Die Höhe h halbiert die Grundseite.' }],
    mal(1100, (z) => { figur.linie(z, 'halb', [0, 0], [.5, 0], hex(GOLD), 4.6); seite(z, 'halb', ['a', { in: '/' }, '2'], [.15, .035], 3); }),
    mal(900, (z) => { figur.quadrat(z, 'a', 0); const r = z.gm / 20 * .345, n = 7, P = figur.perlen(z, vonGold, z.ton(0), r, n), Q = figur.perlen(z, vonRot, z.ton(0), r, n), S = []; z.strich(S, z.G(C), z.G(B), z.ton(0), 3); z.perlen = { r, n, P, Q, gold: z.setze(P, { ebene: 1, zug: .5, dauer: 1, aus: S, reihe: (p, q) => q / P.length }).liste, rot: z.setze(Q, { ebene: 1, zug: .7, dauer: 1, aus: S, reihe: (p, q) => q / Q.length }).liste }; }),
    mal(1500, (z) => { const eng = z.gm < 100; z.quelleA = figur.wort(z, 'a', { hoch: ['a', '2'] }, [B[0] + N[0], 0], 0, { aus: 'rechts', dy: eng ? -2 : -22, px: eng ? 16 : 21 }); if (!eng) figur.wort(z, 'a', '400 Punkte', [B[0] + N[0], 0], 0, { aus: 'rechts', dy: -3, px: 15 }); }),
    mal(1900, (z) => {   // Die Punkte teilen sich auf. Zurück bleibt, gefärbt nach Ziel, wo sie herkamen
      const { r, n, gold, rot } = z.perlen, hell = z.papier(), g1 = hex(GOLD), g2 = z.ton(1), L = [];
      figur.quadrat(z, 'halb', 3); figur.quadrat(z, 'h', 1);
      for (const q of PLATZ.a) { const p = z.G(q.p); scheibe(L, p[0], p[1], misch(hell, q.gold ? g1 : g2, .55), r * 1.75); } z.mitglieder.a.push(z.setze(L, { ebene: 0, dauer: .6, warten: .5 }).liste);
      const V = []; z.strich(V, z.G([C[0] + R[0] * .5 + N[0] * .5, C[1] + R[1] * .5 + N[1] * .5]), z.G([C[0] + R[0] + N[0] * .5, C[1] + R[1] + N[1] * .5]), g1, 1.4); z.strich(V, z.G([C[0] + R[0] * .5 + N[0] * .5, C[1] + R[1] * .5 + N[1] * .5]), z.G([C[0] + R[0] * .5 + N[0], C[1] + R[1] * .5 + N[1]]), g1, 1.4); z.mitglieder.a.push(z.setze(V, { ebene: 1, zug: .4, dauer: .7, warten: .5 }).liste);
      z.ziel = { halb: figur.perlen(z, zielGold, g1, r, n), h: figur.perlen(z, zielRot, g2, r, n) };
      z.umziehen(gold, z.ziel.halb, { zug: .8, dauer: 1.3 }); z.umziehen(rot, z.ziel.h, { zug: 1.1, dauer: 1.4, warten: .4 }); z.mitglieder.halb.push(gold); z.mitglieder.h.push(rot);
    }),
    [100, { satz: 'Die 400 Punkte aus a² füllen genau die beiden anderen Quadrate.' }],
    mal(1300, (z) => {
      const eng = z.gm < 100; figur.wort(z, 'h', { hoch: ['h', '2'] }, [-H, H], 1, { dy: eng ? -5 : -26, px: eng ? 16 : 21 }); if (!eng) figur.wort(z, 'h', '300 Punkte', [-H, H], 1, { dy: -7, px: 15 });
      figur.wort(z, 'halb', { hoch: [{ klammer: { bruch: ['a', '2'] } }, '2'] }, [.5, -.25], 3, { dx: 8, dy: eng ? 6 : -2, px: eng ? 16 : 19 }); if (!eng) figur.wort(z, 'halb', '100 Punkte', [.5, -.5], 3, { dx: 8, dy: -1, px: 15 });
      tipp(z, 'a', { name: 'Quadrat über der Seite a', wert: 'a² = 400 Punkte', info: 'Jeder Punkt steht für gleich viel Fläche. Ein Viertel ist golden, drei Viertel sind rot.' });
      tipp(z, 'h', { name: 'Quadrat über der Höhe h', wert: 'h² = 300 Punkte', info: '300 von 400 Punkten. Das sind drei Viertel von a².' });
      tipp(z, 'halb', { name: 'Quadrat über der halben Seite', wert: '(a/2)² = 100 Punkte', info: '100 von 400 Punkten. Das ist ein Viertel von a².' });
    }),
    mal(2000, (z) => { z.titelG = [['h', z.ziel.h], ['halb', z.ziel.halb], ['a', [...z.perlen.P, ...z.perlen.Q]]].map(([n, P]) => ({ key: '#' + n, slot: n, n, P, seite: 'r' })); z.zeileZeigen(0); }),
    mal(2000, (z) => z.zeileZeigen(1)), mal(1500, (z) => z.zeileZeigen(2)),
    [100, { satz: 'Also ist h\u00a0≈\u00a00,87\u00a0a.' }],
  ];

  window.ANTWORTEN.push({
    id: 'dreieck', zeile: 'Mathe, Schritt für Schritt gezeichnet.', welt: 'mathe', frage: 'Wie berechne ich die Höhe im gleichseitigen Dreieck?', worte: ['dreieck', 'höhe', 'pythagoras'],
    bild: { malen: startbild, kipp: -.3, wiegen: .3, breit: 1.13, hoch: .99 }, hinweis: 'Tippe auf ein Quadrat oder eine Formel', plan,
    mehr: { text: 'Rechenweg: h² + (a/2)² = a². Daraus folgt h² = ¾ · a² und h = ½ · a · √3. Beispiel: Ist die Seite 10 cm lang, dann ist die Höhe ½ · 10 cm · √3, also rund 8,66 cm. Die Punkte zeigen nur, wie sich die Flächen aufteilen. Bewiesen wird der Satz des Pythagoras damit nicht.', kopf: 'Höhe für verschiedene Seitenlängen', werte: [['a = 2 cm', 'h ≈ 1,73 cm'], ['a = 5 cm', 'h ≈ 4,33 cm'], ['a = 10 cm', 'h ≈ 8,66 cm'], ['a = 12 cm', 'h ≈ 10,39 cm']] },
  });
})();
