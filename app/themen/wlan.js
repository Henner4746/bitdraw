/* Thema wlan. Nur diese Datei gehört dem Thema; Regeln in ../../THEMA.md
   Bildidee: Funkstraßen. Aus einem Router laufen drei Straßenbündel auf dich zu.
   Breite der Straße = Kanalbreite (maßstäblich), Zahl der Straßen = Funkbereiche,
   ankommende Pakete pro Sekunde = Höchsttempo (exakt im Verhältnis der Werte). */
(() => {
  'use strict';
  const G = [4, 37, 36];   // Grund, für Mischfarben
  const W = window.WELTEN.funk = { grund: '#042524', tinte: '#eafff5', leise: '#b5dccf', flaeche: '#0d423e', farben: ['#ffe14d', '#4df0a6', '#ff7d55', '#92dcff', '#f4b6ff', '#eafff5'], form: 0, add: false, halo: 0, wirbel: 30 };
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  const grund = G.map((v) => v / 255), weiss = [1, 1, 1], leise = rgb(W.leise), tinte = rgb(W.tinte);
  const misch = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const tief = (c) => c.map((v) => v * v * .4);   // dunkle, satte Stufe statt Mischung mit Petrol (die wird braun)
  const bruch = (x) => x - Math.floor(x);
  const ruhig = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Was zuerst gezeichnet wird, liegt unten: die nächsten K Teilchen nach Nummer ordnen
  function schichten(z, K) { const f = z.s.frei, t = f.splice(Math.max(0, f.length - K)); t.sort((a, b) => b - a); z.s.frei = f.concat(t); }

  // Ein Teilchen, das dauernd von a nach b läuft, mit fester Phase. So bleiben Kopf und Schweif eines Pakets zusammen.
  // ab: Sekunden, bis die Quelle öffnet. Das Teilchen erscheint erst, wenn es dort zum ersten Mal losläuft.
  function laufen(z, a, b, c, g, tempo, phase, o) {
    const s = z.s; if (!s.frei.length) return;
    const i = s.frei[s.frei.length - 1], M = s.d[6], T = s.d[5];
    const dx = (bruch(phase * 91.7) - .5) * 5, dy = (bruch(phase * 47.3) - .5) * 5;   // Streuung des Motors herausrechnen
    s.fluss([a[0] - dx, a[1] - dy, a[2]], [b[0] - dx, b[1] - dy, b[2]], 1, c, g, tempo, { id: o.id, spin: o.spin });
    M[i * 3] = phase; if (ruhig()) return;
    const t0 = s.zeit + (o.ab || 0); T[i * 4] = (Math.ceil(t0 * tempo + phase) - phase) / tempo; T[i * 4 + 1] = .06;
  }

  // ---------- Vergleichsansicht „Straßen“ ----------
  // S: [{ name, farbe, strassen: [Breiten], menge, schnell, zeilen: [...] }]
  const FERN = .33, ZELLE = 4.4;
  function buehne(z, S) {
    schichten(z, 46000);
    const H = z.u - z.o, B = z.r - z.l, eng = H < 330;
    const b = z.bau = { eng, S, gross: eng ? 32 : 58, klein: eng ? 24 : 34 };
    b.text = eng ? 117 : 168; b.router = eng ? 28 : 46;
    const oben = z.o + b.router, unten = z.u - b.text;                  // Anfang und Vorderkante der Straßen
    b.Y = Math.max(90, unten - oben) / (1 - FERN);   // in niedrigen Fenstern sonst negativ: die Straße hätte kein Ende
    const dy = unten - b.Y; z.s.mitte = [z.s.mitte[0], z.s.mitte[1] + dy]; z.verschieben(-dy);   // Fluchtpunkt
    z.o -= dy; z.u -= dy; b.Z = 1000 - 1000 / FERN; b.menge = MENGE * Math.max(.5, Math.min(1.1, b.Y / 310)); b.yf = b.Y * FERN;
    // Spalten: gleiche Pixel je MHz für alle
    const luft = eng ? 25 : 24, fuge = 5, fugen = S.reduce((n, s) => n + s.strassen.length - 1, 0);
    b.mass = (B - luft * (S.length - 1) - fuge * fugen) / S.reduce((n, s) => n + s.strassen.reduce((p, q) => p + q, 0), 0);
    let x = z.l; S.forEach((s) => { s.x = x; s.bahnen = s.strassen.map((w) => { const q = [x, x + w * b.mass]; x = q[1] + fuge; return q; }); x -= fuge; s.x2 = x; x += luft; });
    router(z, b);
  }
  function router(z, b) {
    const P = [], c = b.eng ? 2 : 3, w = Math.round((z.r - z.l) * FERN / 2 / c) + 5, h = b.eng ? 8 : 9, y0 = b.yf - h * c, hoch = Math.floor((b.router - h * c) / c) - 1;
    const pix = (i, j, f) => P.push(i * c, y0 + j * c, 0, 0, 0, 0, ...f, 1, c + .25);
    for (let j = 0; j < h; j++) for (let i = -w; i <= w; i++) { if ((j === 0 || j === h - 1) && Math.abs(i) > w - 2) continue; pix(i, j, misch(tinte, grund, j === 0 ? 0 : j === h - 1 ? .7 : j > h - 5 ? .34 : .12)); }
    for (const x of [-1, -.4, .4, 1]) for (let j = 1; j <= hoch; j++) for (const d of [0, 1]) pix(Math.round(x * (w - 5)) + d, -j, j === hoch ? weiss : misch(tinte, grund, d ? .55 : .25));
    for (const s of b.S) for (const q of s.bahnen) for (let i = Math.round(q[0] * FERN / c); i <= Math.round(q[1] * FERN / c); i++) for (let j = h - 4; j < h; j++) pix(i, j, j === h - 4 ? tief(s.farbe) : j === h - 1 ? misch(s.farbe, weiss, .5) : s.farbe);
    z.s.teil(P, { zug: .5, dauer: 1, reihe: (p, q) => Math.abs(p[q]) / (w * c) });
  }
  function strasse(z, n) {
    const b = z.bau, s = b.S[n], c = s.farbe, idT = z.s.naechste++, idS = z.s.naechste++, idB = z.s.naechste++, P = [], K = [];
    // Boden: Pixelraster in echter Perspektive, Zeilen so weit auseinander wie eine Zelle hoch ist
    for (let p = FERN; p < 1; p += ZELLE * p / b.Y) {
      const zt = 1000 - 1000 / p, nah = (p - FERN) / (1 - FERN), zeile = Math.round(Math.log(p) * b.Y / ZELLE);
      s.bahnen.forEach(([x0, x1]) => {
        const m = Math.max(2, Math.round((x1 - x0) / ZELLE)), d = (x1 - x0) / m;
        for (let i = 0; i < m; i++) { const rand = i === 0 || i === m - 1; P.push(x0 + (i + .5) * d, b.Y, zt, 0, 0, 0, ...(rand ? misch(tief(c), c, .12 + .3 * nah) : misch(grund, tief(c), ((i + zeile) & 1 ? .34 : .5) + .16 * nah)), 1, d * .94); }
      });
    }
    z.s.teil(P, { id: idS, zug: 1, dauer: .7, reihe: (q, j) => (1000 / (1000 - q[j + 2]) - FERN) / (1 - FERN) });
    // Vorderkante: die Breite als Balken
    const breiteste = s.strassen.indexOf(Math.max(...s.strassen)), K2 = [];
    s.bahnen.forEach(([x0, x1], e) => { const m = Math.max(3, Math.round((x1 - x0) / 3)), d = (x1 - x0) / m; for (let i = 0; i < m; i++) for (let j = 0; j < 3; j++) (e === breiteste ? K : K2).push(x0 + (i + .5) * d, b.Y + 2 + j * 3, 0, 0, 0, 0, ...(j ? misch(c, grund, j * .22) : misch(c, weiss, .3)), 1, 3.2); });
    for (const [Q, id] of [[K, idB], [K2, idS]]) z.s.teil(Q, { id, zug: .3, dauer: .6, reihe: (q, j) => .6 + .4 * (q[j] - s.x) / (s.x2 - s.x) });
    // Pakete: pro Sekunde kommen s.menge × b.menge an
    const zellen = []; for (const [x0, x1] of s.bahnen) { const m = Math.max(2, Math.round((x1 - x0) / ZELLE)), d = (x1 - x0) / m; for (let i = 0; i < m; i++) zellen.push([x0 + (i + .5) * d, d, zellen.length]); }
    const tempo = .25 * s.schnell, zahl = Math.round(s.menge * b.menge / tempo), je = zahl / zellen.length, schweif = Math.round(4 * s.schnell * s.schnell);
    for (let i = zellen.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [zellen[i], zellen[j]] = [zellen[j], zellen[i]]; }
    const ring = (p, q) => { const d = Math.abs(p - q); return Math.min(d, 1 - d); }, reihe = [];   // Nachbarspuren versetzt, aber ohne Muster
    for (let i = 0; i < zellen.length; i++) { let best = 0, weit = -1; for (let n = 0; n < 6; n++) { const v = Math.random(), e = Math.min(1, ...[1, 2, 3].map((k) => (i >= k ? ring(v, reihe[i - k]) * (1 + k * .4) : 1))); if (e > weit) { weit = e; best = v; } } reihe.push(best); }
    const versatz = zellen.map((q) => reihe[q[2]]);
    const pakete = Array.from({ length: zahl }, (_, k) => { const q = k % zellen.length, voll = Math.floor(je) + (q < zahl % zellen.length ? 1 : 0); return [zellen[q][0], zellen[q][1], bruch((versatz[q] + Math.floor(k / zellen.length) + Math.random() * .7) / voll)]; });
    const los = (k, zurueck, hoch, f) => laufen(z, [k[0], b.Y - hoch, b.Z], [k[0], b.Y - hoch, 0], [...f, 1], k[1] * .97, tempo, bruch(k[2] - zurueck / -b.Z + 1), { id: idT, ab: .35 });
    const dunkel = tief(c); for (let t = schweif; t > 0; t--) { const f = 1 - t / (schweif + 1); for (const k of pakete) los(k, t * 13, 0, misch(dunkel, c, Math.pow(f, 1.4))); }   // erst alle Schweife, dann alle Köpfe
    for (const k of pakete) los(k, 0, 0, misch(c, weiss, .15)); for (const k of pakete) los(k, 0, 3.6, misch(c, weiss, .72));
    // Randlinien über den Paketen, damit man die Straßen zählen kann
    const R0 = []; for (let p = FERN; p < 1; p += 2 * p / b.Y) for (const [x0, x1] of s.bahnen) for (const x of [x0, x1]) R0.push(x, b.Y, 1000 - 1000 / p, 0, 0, 0, ...misch(dunkel, c, .55 + .35 * (p - FERN) / (1 - FERN)), 1, 1.9);
    z.s.teil(R0, { id: idS, zug: 1, dauer: .7, reihe: (q, j) => (1000 / (1000 - q[j + 2]) - FERN) / (1 - FERN) });
    // Werte
    const X = s.x, T = [], Q = [], R = [], breit = (n < b.S.length - 1 ? b.S[n + 1].x : z.r) - X - 8, best = s.best; let y = b.Y + (b.eng ? 15 : 19);
    z.text(T, s.name, X, y, { px: 17, gew: 800, farbe: c }); y += b.eng ? 17 : 18;
    const g = best ? b.gross : b.klein; z.text(T, s.zeilen[0].kurz, X, y + (b.gross - g) * 1.0, { px: g, gew: 800, farbe: best ? c : tinte }); const yZ = y; y += b.gross * 1.1;
    z.text(T, s.zeilen[0].einheit, X, y, { px: 15, farbe: leise }); y += b.eng ? 19 : 25; const yG = y;
    z.text(Q, s.zeilen[1].kurz, X, y, { px: 15, max: breit, farbe: tinte }); y += b.eng ? 18 : 22; const yB = y;
    z.text(R, s.zeilen[2].kurz, X, y, { px: 15, max: breit, farbe: tinte });
    const kommt = { zug: .35, dauer: .9, reihe: (q, j) => (q[j] - X) / 120 };
    z.s.teil(T, { id: idT, ...kommt }); z.s.teil(Q, { id: idS, ...kommt }); z.s.teil(R, { id: idB, ...kommt });
    // Antippen: Zahl oder Straße = Tempo, GHz = Straßen, MHz oder Kante = Breite
    const re = X + breit + 8, feld = (a, e) => (Px, Py) => (Px > X - 10 && Px < re && Py >= a && Py < e ? 0 : 999);
    const auf = (Px, Py) => { const p = Py / b.Y; if (p < FERN || p > 1) return 999; const l = s.x * p, r = s.x2 * p; return Px < l ? l - Px : Px > r ? Px - r : 0; };
    const neu = (id, v, d) => z.treffer.push({ id, name: `${s.name}: ${v.name}`, wert: v.gross, info: v.info, d });
    neu(idT, s.zeilen[0], (Px, Py) => Math.min(auf(Px, Py), feld(b.Y + 12, yG - 2)(Px, Py)));
    neu(idS, s.zeilen[1], feld(yG - 2, yB - 2));
    neu(idB, s.zeilen[2], (Px, Py) => Math.min(feld(yB - 2, yB + 34)(Px, Py), feld(b.Y, b.Y + 12)(Px, Py)));
  }

  const MENGE = 4.4;   // Pakete pro Sekunde je Gbit/s; kurze Straßen bekommen weniger, aber für alle Spalten gleich
  // WLAN 7: Der fertige Standard von 2024 erlaubt 8 Datenströme, also 23. Die oft genannten 46 waren mit 16 geplant.
  const TEMPO7 = 23;
  const gbit = (wert, zusatz) => { const t = String(wert).replace('.', ','), sek = Math.max(1, Math.round(40 / wert)); return { name: 'Höchsttempo', kurz: t, einheit: 'Gbit/s', gross: t + ' Gbit/s', info: `Gbit/s heißt: so viele Daten pro Sekunde. Auf dem Papier lädt ein Film (5 GB) in ${sek} ${sek > 1 ? 'Sekunden' : 'Sekunde'}. ${zusatz || 'Im Alltag dauert es länger.'}` }; };
  const ghz = (kurz, info) => ({ name: 'Funkbereiche', kurz: kurz + ' GHz', gross: kurz + ' GHz', info });
  const mhz = (wert, info) => ({ name: 'Straßenbreite', kurz: wert + ' MHz', gross: wert + ' MHz', info });
  const WLAN = () => [
    { name: 'WLAN 5', farbe: rgb(W.farben[0]), strassen: [160], menge: 6.9, schnell: 1, zeilen: [gbit(6.9), ghz('5', 'GHz nennt den Funkbereich. Jeder ist eine eigene Straße durch die Luft. WLAN 5 hat nur eine.'), mhz('160', 'MHz sagt, wie breit die breiteste Straße ist. Je breiter, desto mehr Daten passen nebeneinander.')] },
    { name: 'WLAN 6', farbe: rgb(W.farben[1]), strassen: [40, 160], menge: 9.6, schnell: 1.08, zeilen: [gbit(9.6), ghz('2,4 + 5', 'GHz nennt den Funkbereich. Jeder ist eine eigene Straße. Die schmale mit 2,4 kommt besser durch Wände.'), mhz('160', 'MHz sagt, wie breit die breiteste Straße ist. Hier genauso breit wie bei WLAN 5.')] },
    { name: 'WLAN 7', farbe: rgb(W.farben[2]), strassen: [40, 160, 320], menge: TEMPO7, schnell: 1.45, best: true, zeilen: [gbit(TEMPO7, 'Oft liest man 46, das war nur geplant.'), ghz('2,4 + 5 + 6', 'GHz nennt den Funkbereich. Jeder ist eine eigene Straße. Die dritte mit 6 ist die breiteste.'), mhz('320', 'MHz sagt, wie breit die breiteste Straße ist. Doppelt so breit: doppelt so viel Platz.')] },
  ];

  // ---------- Startmotiv: Funkzeichen aus Pixelblöcken, durch das Signalwellen laufen ----------
  function zeichen(z) {
    schichten(z, 32000);
    const m = z.mass, c = m / 38, oy = .64 * m, bogen = [[.29, .4, 0, 1], [.54, .69, 1, 1.1], [.84, 1.2, 2, 1.5]], tiefe = 14;
    const C = [0, 1, 2].map((i) => rgb(W.farben[i])), zellen = [], n = Math.ceil(1.25 * m / c), id = z.s.naechste++;
    for (let i = -n; i <= n; i++) for (let j = -n; j <= 6; j++) {
      const r = Math.hypot(i, j) * c / m, w = Math.abs(Math.atan2(i, -j));
      if (r < .135) zellen.push([i, j, tinte]); else if (w < .79) { const b = bogen.find((q) => r >= q[0] && r <= q[1]); if (b) zellen.push([i, j, C[b[2]]]); }
    }
    // Wellen laufen hinter dem Zeichen nach außen, sichtbar nur in den Lücken
    const hinten = -tiefe * c * .4;
    for (let k = 0; k < 5; k++) for (let t = 2; t >= 0; t--) for (let a = -32; a <= 32; a++) {
      const w = a / 32 * .78, x = Math.sin(w) * m, y = -Math.cos(w) * m;
      laufen(z, [x * .1, oy + y * .1, hinten], [x * 1.42, oy + y * 1.42, hinten], [...misch(rgb('#2f9c8c'), grund, t * .28), 1], c * .8, .16, bruch(k / 5 - t * .02 + 1), { id, spin: 1, ab: 1 });
    }
    for (let t = 0; t < tiefe; t++) {   // Blöcke von hinten nach vorn
      const P = [], vorn = t === tiefe - 1;
      for (const [i, j, f] of zellen) P.push(i * c, oy + j * c, (t - tiefe / 2) * c * .8, 0, 0, 0, ...(vorn ? misch(f, tief(f), ((i + j) & 1) ? .16 : .04) : misch(tief(f), f, .1 + .35 * t / tiefe)), 1, c * (vorn ? .84 : 1.04));
      z.s.teil(P, { spin: 1, zug: .9, dauer: 1.2, reihe: (p, q) => Math.hypot(p[q], p[q + 1] - oy) / m / 1.25 });
    }
    // Pakete strömen durch jeden Bogen: innen wenige, außen eine Flut
    const vor = tiefe * c * .4;
    for (const [r0, r1, f, v] of bogen) { const zahl = [16, 44, 230][f]; for (let k = 0; k < zahl; k++) { const w = ((k + Math.random()) / zahl - .5) * 1.5, x = Math.sin(w) * m, y = -Math.cos(w) * m, ph = Math.random(), tempo = .1 * v / (r1 - r0);
      for (let t = 3; t >= 0; t--) laufen(z, [x * (r0 + .02), oy + y * (r0 + .02), vor], [x * (r1 - .02), oy + y * (r1 - .02), vor], [...misch(weiss, C[f], .12 + t * .2), 1], c * .84, tempo, bruch(ph - t * .024 / (r1 - r0) + 1), { id, spin: 1, ab: 1.6 }); } }
  }

  const mal = (f) => ({ mal: f });
  window.ANTWORTEN.push({
    id: 'wlan', zeile: 'Vergleiche, die du sofort siehst.', welt: 'funk', frage: 'Was ist besser: WLAN 5, 6 oder 7?', worte: ['wlan', 'wifi', 'wi-fi'],
    hinweis: 'Tippe auf Gbit/s, GHz oder MHz',
    bild: { malen: zeichen, kipp: -.16, wiegen: .6, breit: .92, hoch: .86 },
    plan: [
      [250, { kopf: { art: 'strassen', titel: 'WLAN 7 hängt alle ab', unter: 'So viel geht höchstens, auf dem Papier' } }],
      [900, mal((z) => buehne(z, WLAN()))],
      [1300, mal((z) => strasse(z, 0))],
      [1300, mal((z) => strasse(z, 1))],
      [1500, mal((z) => strasse(z, 2))],
      [600, { satz: 'WLAN 7 ist am schnellsten, aber nur, wenn Router und Handy es beide können.' }],
      [300, { satz: 'Für die meisten Wohnungen reicht WLAN 6.' }],
    ],
    mehr: {
      text: 'Die Zeichnung ist maßstäblich: Straßenbreite ist Kanalbreite, und die Pakete kommen im Verhältnis 6,9 zu 9,6 zu 23 an. Das sind theoretische Grenzen, kein Gerät erreicht sie. Für WLAN 7 liest man oft 46 Gbit/s. So war es mit 16 Datenströmen geplant, der fertige Standard erlaubt 8. In Wahrheit sind alle Funkwellen gleich schnell. Mehr Tempo heißt, dass mehr Daten gleichzeitig ankommen. WLAN 6E nutzt zusätzlich 6 GHz.',
      kopf: 'Breiteste Funkstraße je Bereich',
      werte: [['2,4 GHz (WLAN 6 und 7)', '40 MHz'], ['5 GHz (WLAN 5, 6 und 7)', '160 MHz'], ['6 GHz (WLAN 7)', '320 MHz']],
      quelle: ['Wikipedia: Wi-Fi 7', 'https://en.wikipedia.org/wiki/Wi-Fi_7'],
    },
  });
})();
