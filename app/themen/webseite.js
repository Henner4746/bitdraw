/* Thema webseite. Nur diese Datei gehört dem Thema; Regeln in ../../THEMA.md
   1. Pixel-Bildhauer: malt 3D-Gegenstände mit Tiefenpuffer in ein Raster, ein Teilchen je sichtbarer Zelle
   2. Gegenstände  3. Bühne: Platz, Wege, Beschriftung  4. Regie: Pakete hüpfen Schritt für Schritt  5. Bauplan */
(() => {
  'use strict';
  const L = (ms, ...z) => z.map((q) => [ms, q]);
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  const ruhig = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.WELTEN.postweg = { grund: '#0a3140', tinte: '#f4fff7', leise: '#bfe0e2', flaeche: '#14505f', farben: ['#ff9a78', '#ffd960', '#6fe6ae', '#92dcff', '#fff3d6', '#ff9a78'], form: 0, add: false, halo: 0, wirbel: 30 };

  // ---------- 1. Pixel-Bildhauer ----------
  // Jeder Stoff hat fünf Töne von Schatten bis Glanz; dazwischen wird gerastert statt gemischt
  const STOFF = {
    koralle: ['#7d2740', '#b8404c', '#ec6a58', '#ff9a78', '#ffd0ac'], gelb: ['#8d4b22', '#c87a26', '#f2b23c', '#ffd960', '#fff2b0'],
    minze: ['#0f5b5c', '#1c8577', '#3cb98d', '#6fe6ae', '#c8ffdc'], stein: ['#124858', '#1b6070', '#2f7f8b', '#59a9a9', '#9ad6c9'],
    papier: ['#8b8f93', '#c4bba9', '#eadfc3', '#fff4dc', '#ffffff'], nacht: ['#041a24', '#07222e', '#0c3040', '#174a5c', '#3a7f90'], himmel: ['#2a5f8f', '#3f86b8', '#68b4e0', '#92dcff', '#d8f4ff'],
  };
  for (const k in STOFF) STOFF[k] = STOFF[k].map(rgb);
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + .5) / 16), LICHT = [-.46, -.72, .52];
  const ton = (stoff, h, i, j) => { const s = STOFF[stoff], v = Math.max(0, Math.min(3.999, h * 4)), k = Math.floor(v); return s[k + (v - k > BAYER[(j & 3) * 4 + (i & 3)] ? 1 : 0)]; };

  // Lage eines Gegenstands: erst um die Hochachse (gier), dann von oben gesehen (blick)
  function lage(x, y, z, gier, blick) {
    const a = Math.cos(gier), b = Math.sin(gier), c = Math.cos(blick), d = Math.sin(blick);
    const r = (X, Y, Z) => { const x1 = X * a + Z * b, z1 = Z * a - X * b; return [x1, Y * c + z1 * d, z1 * c - Y * d]; };
    return { r, p: (X, Y, Z) => { const q = r(X, Y, Z); return [q[0] + x, q[1] + y, q[2] + z]; } };
  }
  class Raster {
    constructor(c) { this.c = c; this.z = new Map(); }
    setze(p, farbe, id, h, stoff) {
      const c = this.c, i = Math.round(p[0] / c), j = Math.round(p[1] / c), k = (i + 2000) * 4096 + j + 2000, alt = this.z.get(k);
      if (alt && alt[2] >= p[2]) return; this.z.set(k, [i, j, p[2], farbe || ton(stoff, h, i, j), id]);
    }
    // Ebene Fläche: Ecke O, Kanten U und V. farbe(u, v) in Pixeln -> Stoff, [Stoff, Helligkeit dazu], Farbwert oder null
    flaeche(T, O, U, V, N, id, farbe) {
      const n = T.r(...N); if (n[2] <= .01) return;
      const hell = .16 + .8 * Math.max(0, n[0] * LICHT[0] + n[1] * LICHT[1] + n[2] * LICHT[2]), lu = Math.hypot(...U), lv = Math.hypot(...V), s = this.c * .48, nu = Math.ceil(lu / s), nv = Math.ceil(lv / s);
      for (let a = 0; a <= nu; a++) for (let b = 0; b <= nv; b++) {
        const u = a / nu, v = b / nv, f = typeof farbe === 'function' ? farbe(u * lu, v * lv) : farbe; if (!f) continue;
        const p = T.p(O[0] + U[0] * u + V[0] * v, O[1] + U[1] * u + V[1] * v, O[2] + U[2] * u + V[2] * v);
        if (typeof f === 'string') this.setze(p, null, id, hell, f); else if (typeof f[0] === 'string') this.setze(p, null, id, hell + f[1], f[0]); else this.setze(p, f, id);
      }
    }
    // Quader mit Mitte (x,y,z) und halben Kanten (a,b,d)
    kasten(T, x, y, z, a, b, d, id, f, vorn = f, oben = f) {
      const A = 2 * a, B = 2 * b, D = 2 * d;
      this.flaeche(T, [x - a, y - b, z + d], [A, 0, 0], [0, B, 0], [0, 0, 1], id, vorn); this.flaeche(T, [x - a, y - b, z - d], [A, 0, 0], [0, 0, D], [0, -1, 0], id, oben);
      this.flaeche(T, [x - a, y - b, z - d], [0, 0, D], [0, B, 0], [-1, 0, 0], id, f); this.flaeche(T, [x + a, y - b, z + d], [0, 0, -D], [0, B, 0], [1, 0, 0], id, f);
    }
    // Liegende Platte mit beliebigem Umriss [x, z], oben bei y = 0
    platte(T, eck, dick, id, f, oben = f) {
      const xs = eck.map((e) => e[0]), zs = eck.map((e) => e[1]), x0 = Math.min(...xs), z0 = Math.min(...zs), x1 = Math.max(...xs), z1 = Math.max(...zs);
      this.flaeche(T, [x0, 0, z0], [x1 - x0, 0, 0], [0, 0, z1 - z0], [0, -1, 0], id, (u, v) => (drin(eck, x0 + u, z0 + v) ? (typeof oben === 'function' ? oben(x0 + u, z0 + v) : oben) : null));
      eck.forEach((e, i) => { const g = eck[(i + 1) % eck.length], dx = g[0] - e[0], dz = g[1] - e[1], l = Math.hypot(dx, dz) || 1; this.flaeche(T, [e[0], 0, e[1]], [dx, 0, dz], [0, dick, 0], [dz / l, 0, -dx / l], id, f); });
    }
    // Zellen eines Teils als Teilchen; die Tiefe bleibt erhalten, damit sich beim Wiegen alles räumlich verschiebt
    teile(id, g) { const P = []; for (const q of this.z.values()) if (q[4] === id) { const k = (1000 - q[2]) / 1000; P.push(q[0] * this.c * k, q[1] * this.c * k, q[2], 0, 0, 0, ...q[3], 1, g || this.c * 1.2); } return P; }
  }
  function drin(e, x, y) { let d = false; for (let i = 0, j = e.length - 1; i < e.length; j = i++) if ((e[i][1] > y) !== (e[j][1] > y) && x < (e[j][0] - e[i][0]) * (y - e[i][1]) / (e[j][1] - e[i][1]) + e[i][0]) d = !d; return d; }
  const rund = (x, y, w, h, r) => { const dx = Math.max(r - x, x - w + r, 0), dy = Math.max(r - y, y - h + r, 0); return dx * dx + dy * dy <= r * r && x >= 0 && y >= 0 && x <= w && y <= h; };

  // ---------- 2. Gegenstände ----------
  const KATZE = ['.o.......o...', '.oo.....oo...', '.ooodododoo..', '.ooooooooo...', '.ookoookoo.o.', '.ooowwwooo.oo', '.oowwnwwoo..o', '..oowwwoo...o', '...ooooo...oo', '..ooowooo.oo.', '..oowwwooooo.', '..oowwwoooo..', '..oowwwooo...', '..ww.o.ww....'];
  const KF = { o: rgb('#f08a3c'), d: rgb('#b9562a'), k: rgb('#17303a'), w: rgb('#fff6e4'), n: rgb('#e0566a') };
  // Das stehende Handy. Der Bildschirm ist zuerst dunkel; die Seite kommt als eigene Zellen obendrauf
  function handy(R, H, seite) {
    const { w, h, T } = H, d = 7, b = 5, sw = w - 2 * b, sh = h - 2 * b, r = 11;
    if (!seite) {
      R.flaeche(T, [-w / 2, -h / 2, d], [w, 0, 0], [0, h, 0], [0, 0, 1], 'handy', (x, y) => {
        if (!rund(x, y, w, h, r)) return null; const X = x - b, Y = y - b;
        if (!rund(X, Y, sw, sh, r - 4)) return ['koralle', x < 2.4 || y < 2.4 ? .2 : 0];
        if (Y > 7 && Y < 29 && rund(X - 4, Y - 7, sw - 8, 22, 6)) return STOFF.papier[3];
        return ton('nacht', .55 - .4 * Y / sh + (X + Y * .5 > sw * .8 && X + Y * .5 < sw * 1.15 ? .12 : 0), Math.round(X / R.c), Math.round(Y / R.c));
      });
      const n = 90, um = []; for (let i = 0; i <= n; i++) { const t = i / n * 2 * (w + h); um.push(t < h ? [0, h - t] : t < h + w ? [t - h, 0] : t < 2 * h + w ? [w, t - h - w] : [w - (t - 2 * h - w), h]); }
      const ecke = um.map(([x, y]) => { const cx = Math.max(r, Math.min(w - r, x)), cy = Math.max(r, Math.min(h - r, y)), l = Math.hypot(x - cx, y - cy) || 1; return [cx + (x - cx) / l * r, cy + (y - cy) / l * r, (x - cx) / l, (y - cy) / l]; });
      for (let i = 0; i < n; i++) { const e = ecke[i], g = ecke[i + 1]; R.flaeche(T, [e[0] - w / 2, e[1] - h / 2, -d], [g[0] - e[0], g[1] - e[1], 0], [0, 0, 2 * d], [e[2], e[3], 0], 'handy', (u, v) => ['koralle', v > 5 && v < 7 ? -.2 : .08]); }
      return;
    }
    // Die Seite: helles Blatt, Bild mit Katze, Überschrift (kommt als Schrift), Textzeilen, Knopf
    const bo = 34, bh = Math.min(sh * .4, 14 * H.kp + 12), ty = bo + bh + 30, zeilen = sh > 150 ? [.94, .8, .9, .5] : [.92, .6], za = sh > 150 ? 9 : 8, ky = ty + zeilen.length * za + 6;
    const teil = (id, f) => R.flaeche(T, [-w / 2 + b, -h / 2 + b, d + .5], [sw, 0, 0], [0, sh, 0], [0, 0, 1], id, (x, y) => (rund(x, y, sw, sh, r - 4) ? f(x, y, Math.round(x / R.c), Math.round(y / R.c)) : null));
    teil('zeilen', (x, y) => { const k = Math.floor((y - ty) / za); return y >= ty && zeilen[k] && (y - ty) % za < 4.2 && x > 7 && x < 7 + (sw - 14) * zeilen[k] ? STOFF.stein[2] : null; });
    if (ky + 17 < sh) teil('knopf', (x, y) => (rund(x - 7, y - ky, sw * .5, 14, 4) ? STOFF.koralle[2] : null));
    teil('bild', (x, y, i, j) => {
      if (y < bo || y > bo + bh) return null; const kx = Math.floor((x - sw / 2 + 6 * H.kp) / H.kp), kz = Math.floor((y - bo - bh + 14 * H.kp) / H.kp), q = KATZE[kz] && KATZE[kz][kx];
      if (q && q !== '.') return KF[q]; if (y > bo + bh - 7) return STOFF.minze[y > bo + bh - 4 ? 1 : 2];
      return Math.hypot(x - sw * .84, y - bo - 13) < 8 ? STOFF.gelb[4] : ton('himmel', .42 + .5 * (y - bo) / bh, i, j);
    });
    teil('blatt', (x, y) => (y > bo ? STOFF.papier[3] : null));
    H.titelY = bo + bh + 5;
  }
  // Das aufgeschlagene Adressbuch: links Namen, rechts Nummern, bunte Reiter am Rand
  function buch(R, B) {
    const { T, l, t } = B, D = l * .15, dick = 8, hoehe = (u) => dick + D * Math.sin(Math.PI * Math.pow(u, .55)) * (1 - .25 * u), n = 5, s = R.c * .42;
    R.platte(T, [[-l - 5, -t - 4], [l + 5, -t - 4], [l + 5, t + 4], [-l - 5, t + 4]], 5, 'buch', 'gelb');
    ['koralle', 'himmel', 'minze', 'koralle', 'himmel'].forEach((f, i) => R.kasten(T, l + 5, -dick * .6, -t + (i + .5) * 2 * t / 5, 8, 2.5, t / 5 - 2, 'buch', f));
    for (const v of [-1, 1]) {
      for (let a = 0; a <= l / s; a++) {
        const u = a * s / l, h = hoehe(u), e = .02, st = (hoehe(Math.min(1, u + e)) - hoehe(Math.max(0, u - e))) / ((Math.min(1, u + e) - Math.max(0, u - e)) * l), q = Math.hypot(1, st), N = T.r(-v * st / q, -1 / q, 0), hell = .2 + .78 * Math.max(0, N[0] * LICHT[0] + N[1] * LICHT[1] + N[2] * LICHT[2]);
        for (let b = 0; b <= 2 * t / s; b++) {
          const z = -t + b * s, rf = (z + t) / (2 * t) * (n + .6) - .3, k = Math.floor(rf), x = v > 0 ? u : 1 - u, len = [.62, .86, .74, .5, .8][k] * .72;
          const tinte = k >= 0 && k < n && rf - k > .28 && rf - k < .72 && x > .12 && (v < 0 ? x < .12 + len : x < .9 && ((x - .12) * 13) % 3.4 < 2.2);
          const such = k === B.treffer && rf - k > .06 && rf - k < .94 && u > .05 && u < .95, p = T.p(v * u * l, -h, z);
          if (tinte) R.setze(p, such ? STOFF.koralle[0] : STOFF.stein[1], such ? 'fund' : 'buch'); else R.setze(p, such ? STOFF.gelb[3] : null, such ? 'fund' : 'buch', hell, 'papier');
        }
        R.flaeche(T, [v * u * l, -h, t], [s, 0, 0], [0, h, 0], [0, 0, 1], 'buch', (x, y) => ['papier', y % 4 < 2 ? -.3 : -.1]);
      }
      R.flaeche(T, [v * l, -hoehe(1), -v * -t], [0, 0, -v * 2 * t], [0, hoehe(1), 0], [v, 0, 0], 'buch', (x, y) => ['papier', y % 4 < 2 ? -.2 : 0]);
    }
  }
  // Der Server: ein Schrank mit Einschüben und Lämpchen
  function server(R, S) {
    const { T, a, h, d } = S, n = S.faecher, f = (2 * h - 8) / n;
    R.kasten(T, 0, 0, 0, a, h, d, 'server', (x, y) => ['minze', y % f > f - 2.5 ? -.2 : 0], (x, y) => {
      const X = x - 5, Y = y - 5, W = 2 * a - 10, k = Math.floor(Y / f), q = Y - k * f, m = f - 4; if (X < 0 || X > W || Y < 0 || k >= n || q > m) return ['minze', .06];
      if (q < 2) return STOFF.nacht[0];
      if (X > W - 22 && X < W - 5 && q > m * .34 && q < m * .74) { const j = Math.floor((X - W + 22) / 6); if ((X - W + 22) % 6 < 4) return S.lampe(k, j); }
      return X > 5 && X < W - 28 && q > m * .3 && q < m * .8 && X % 5 < 2.6 ? STOFF.stein[2] : STOFF.nacht[2];
    }, (x, y) => ['minze', x > 7 && x < 2 * a - 7 && y > 6 && y < 2 * d - 6 && y % 6 < 2.8 ? -.45 : .05]);
  }
  const insel = (R, T, a, d, id, schatten) => R.platte(T, [[-a, -d], [a, -d], [a, d], [-a, d]], 9, id, (u, v) => ['stein', v < 2.5 ? .12 : -.08], (x, z) => (schatten && schatten(x, z) ? ['stein', -.42] : ['stein', Math.min(a - Math.abs(x), d - Math.abs(z)) < 3 ? .16 : 0]));

  // Kleine Bilder für die Pakete. # Rand, 1 Farbe, 2 hell, 3 dunkel, 4 Himmel, 5 Sonne
  const BILD = {
    frage: ['.###########.', '#11111111111#', '#11112221111#', '#11121112111#', '#11111112111#', '#11111221111#', '#11111111111#', '#11111211111#', '#11111111111#', '.####11#####.', '....#1#......', '....##.......'],
    nummer: ['.#############.', '#1111111111111#', '#1131133313331#', '#1331111311131#', '#1131133311331#', '#1131131111131#', '#1333133313331#', '#1111111111111#', '.#############.'],
    brief: ['###############', '#2111111111112#', '#1211111111121#', '#1121133311211#', '#1112131312111#', '#1111233321111#', '#1111133311111#', '#1111133311111#', '#1111111111111#', '###############'],
    text: ['############', '#2222222222#', '#2333333222#', '#2222222222#', '#2333333332#', '#2222222222#', '#2333332222#', '#2222222222#', '############'],
    foto: ['############', '#4444444554#', '#4444444554#', '#4441444444#', '#4411144444#', '#4111114144#', '#1111111111#', '#1111111111#', '############'],
  };

  // ---------- 3. Bühne ----------
  const TX = ['Wo liegt die Seite?', 'Unter dieser Nummer', 'Schick mir die Seite', 'Hier sind Text und Bilder'];
  const INFO = ['Dein Handy kennt nur den Namen „katze.de“. Für den Weg dorthin braucht es eine Nummer.', 'Sie heißt IP-Adresse und ist wie eine Hausnummer im Internet. Name und Nummer sind hier erfunden.', 'Jetzt fragt dein Handy direkt beim Server. Das Schloss heißt: Die Anfrage ist meist verschlüsselt.', 'Die Seite kommt in vielen kleinen Paketen. Dein Handy setzt sie wieder zusammen.'];
  function buehne(z, K, o = {}) {
    const s = z.s, W = K.r - K.l, H = K.u - K.o, klein = H < 340, c = klein ? 1.6 : 2, R = new Raster(c), w = { z, ids: {}, o, klein };
    const g = Math.max(.6, Math.min(1.25, W / 350, H / 440)), eng = klein && o.texte, ph = eng ? H - 120 : H * (klein ? .56 : .51), pw = Math.max(klein ? 88 : 96, Math.min(150, ph * .52));
    const hx = K.l + pw / 2 + (klein ? 4 : 10), hy = eng ? K.o + 58 + ph / 2 : K.o + H * .505;
    const Ha = { w: pw, h: ph, kp: klein ? 3 : Math.max(4, Math.round(g * 5)), T: lage(hx, hy, 10, .3, .13) };
    const bx = K.r - 78 * g - 4, by = K.o + (o.namen ? 22 : 4) + 56 * g, Bu = { l: 56 * g, t: 40 * g, treffer: 2, T: lage(bx, by, 0, -.26, .86) };
    const sx = K.r - 62 * g - 2, sh = 52 * g, sy = K.u - (o.namen ? 22 : 4) - sh - 25 * g, Se = { a: 33 * g, h: sh, d: 27 * g, faecher: klein ? 4 : 5, T: lage(sx, sy, 0, -.62, .46), lampe: (k, j) => ((k * 3 + j * 5) % 4 === 1 ? STOFF.gelb[3] : (k + j) % 3 ? STOFF.minze[4] : STOFF.koralle[2]) };
    handy(R, Ha); buch(R, Bu); server(R, Se);
    insel(R, lage(...Se.T.p(0, sh + .5, 0), -.62, .46), Se.a + 13 * g, Se.d + 13 * g, 'server', (x, q) => x > -Se.a * .8 && x < Se.a + 10 * g && q > -Se.d - 8 * g && q < Se.d - 4);
    insel(R, lage(...Bu.T.p(0, 5.5, 0), -.26, .86), Bu.l + 17 * g, Bu.t + 11 * g, 'buch', (x, q) => x > -Bu.l + 4 && x < Bu.l + 13 && q > -Bu.t - 8 && q < Bu.t);
    insel(R, lage(...Ha.T.p(0, ph / 2 + .5, 0), .3, .46), pw / 2 + 9 * g, 24 * g, 'handy', (x, q) => x > -pw / 2 + 4 && x < pw / 2 + 5 && q > -18 * g && q < 4);
    const R2 = new Raster(c); handy(R2, Ha, true);

    // Die vier Wege: Viertelbögen aus Pfeilsteinen
    const ho = hy - ph / 2, hu = hy + ph / 2, re = hx + pw / 2, e = klein ? 11 : 15, dy = klein ? 30 : 58, y2 = hy - dy - (eng ? 2 : 0), y3 = hy + dy + (eng ? 13 : 6), y4 = hu + (klein ? 30 : 40);
    const WEG = [
      [[hx, ho - e], eng ? [hx + 8, K.o + 34] : [hx, Math.max(by, K.o + 46)], [bx - Bu.l - 37 * g, by + 6]],
      [[bx + 8, by + 56 * g + 8], [bx + 8, y2], [re + e + 4, y2]],
      [[re + e + 4, y3], [sx - 56 * g, y3 - 4], [sx - 58 * g, Math.max(y3 + 26, sy - 24 * g)]],
      [[sx - 62 * g, o.texte ? y4 : Math.max(y4, sy + sh * .72)], [hx, o.texte ? y4 + 4 : Math.max(y4, sy + sh * .78)], [hx, hu + e + 14 * g]],
    ];
    w.weg = WEG.map((q, k) => {
      const kurve = [], lang = [0]; for (let i = 0; i <= 80; i++) { const t = i / 80, m = 1 - t; kurve.push([0, 1].map((d) => m * m * q[0][d] + 2 * m * t * q[1][d] + t * t * q[2][d])); }
      for (let i = 1; i <= 80; i++) lang.push(lang[i - 1] + Math.hypot(kurve[i][0] - kurve[i - 1][0], kurve[i][1] - kurve[i - 1][1]));
      const ab = klein ? 24 : 26 * Math.max(.9, g), n = Math.max(3, Math.round(lang[80] / ab)), st = [], stoff = ['koralle', 'gelb', 'koralle', 'minze'][k], G = (klein ? .92 : 1) * Math.max(.9, g);
      for (let i = 0; i <= n; i++) { let j = 1; while (j < 80 && lang[j] < lang[80] * i / n) j++; const a = kurve[j - 1], b = kurve[j]; st.push({ x: b[0], y: b[1], w: Math.atan2(b[1] - a[1], b[0] - a[0]) }); }
      st.forEach((p) => {
        const bl = .95, dx = Math.cos(p.w), dz = Math.sin(p.w) / Math.sin(bl), l = Math.hypot(dx, dz), ux = dx / l, uz = dz / l, eck = [[-10, -9], [1, -9], [11, 0], [1, 9], [-10, 9], [-2, 0]].map(([a, b]) => [(a * ux - b * uz) * G, (a * uz + b * ux) * G]);
        R.platte(lage(p.x, p.y, (p.y - hy) * .04 - 20, 0, bl), eck, 6 * G, 'weg' + k, [stoff, -.12], [stoff, .04]);
      });
      return { st, stoff };
    });

    // Beschriftung: flach und immer vor leerem Grund
    const text = [[], [], [], []];
    if (o.texte) {
      const px = 15, nr = klein ? 20 : 25, lu = klein ? 10 : 15, lx = re + (klein ? 12 : 16), mb = K.r - lx;
      const schreibe = (k, x, y, max) => {
        const b = z.text(text[k], String(k + 1), x, y - nr + px - 1, { px: nr, gew: 800, farbe: STOFF[w.weg[k].stoff][3] }).b + 3, zl = z.umbrechen(TX[k], px, 400, max - b);
        zl.forEach((t, i) => z.text(text[k], t, x + b, y + i * 18, { px })); w.weg[k].feld = [x, y - 8, x + b + Math.max(...zl.map((t) => z.breite(t, px, 400))), y + zl.length * 18 + 4]; return [x + b, y + zl.length * 18];
      };
      schreibe(0, K.l, K.o + (klein ? 8 : 26), bx - Bu.l - 26 * g - K.l);
      const q = schreibe(1, lx, y2 + lu + (klein ? 2 : 5), mb); if (!klein) z.text(text[1], '203.0.113.7', q[0], q[1], { px: 15, gew: 800, farbe: STOFF.gelb[3] });
      schreibe(2, lx, y3 - lu - (klein ? 27 : 32), mb); schreibe(3, K.l, y4 + lu + 2, sx - 62 * g - K.l);
    }
    // Reihenfolge im Vorrat = wer oben liegt: 0 Gegenstände, 1 Seite auf dem Handy, 2 Pakete
    const ebene = (n) => { const a = s.N - 11000, b = s.N - 3000, gut = (i) => (n === 0 ? i < a : n === 1 ? i >= a && i < b : i >= b), x = [], y = []; for (const i of s.frei) (gut(i) ? y : x).push(i); s.frei = x.concat(y); };
    const aufHandy = (P) => { const k = []; for (let i = 0; i < P.length; i += 11) { const p = Ha.T.p(P[i] - pw / 2 + 5, P[i + 1] - ph / 2 + 5, 8.5), m = (1000 - p[2]) / 1000; k.push(p[0] * m, p[1] * m, p[2], 0, 0, 0, P[i + 6], P[i + 7], P[i + 8], P[i + 9], P[i + 10]); } return k; };
    const bild = (id, zusatz = {}) => { ebene(0); w.ids[id] = zusatz.id || s.naechste++; return s.teil(R.teile(id), { spin: 1, zug: .5, dauer: 1.1, ...zusatz, id: w.ids[id] }); };
    const von0bis1 = (v) => Math.max(0, Math.min(1, v)), hoch = (y0, h) => (P, q) => von0bis1((y0 + h / 2 - P[q + 1]) / h);
    const feld = (x0, y0, x1, y1) => (X, Y) => Math.hypot(Math.max(x0 - X, 0, X - x1), Math.max(y0 - Y, 0, Y - y1));

    w.faerbe = (liste, c) => { for (const i of liste) for (let j = 0; j < 3; j++) s.d[4][i * 4 + j] = c[j]; s.dirty = true; };
    w.gefunden = () => { w.schon = true; for (const i of w.fund) s.starten(i, 0, ruhig() ? .01 : .6); w.faerbe(w.gelb, STOFF.gelb[3]); w.faerbe(w.rot, STOFF.koralle[0]); };
    w.zeigeHandy = () => {
      bild('handy', { reihe: hoch(hy, ph) }); const P = []; z.text(P, 'katze.de', (pw - 10) / 2, 10, { px: 15, aus: 'mitte', farbe: STOFF.nacht[1] });
      ebene(1); s.teil(aufHandy(P), { id: w.ids.handy, spin: 1, zug: .6, reihe: (p, q) => von0bis1(.5 + (p[q] - hx) / 70) });
      z.treffer.push({ id: w.ids.handy, name: 'Start und Ziel', wert: 'Dein Handy', info: 'Hier tippst du den Namen der Seite ein. Am Ende setzt dein Browser hier alles zusammen.', d: feld(hx - pw / 2, ho, re, hu) });
    };
    w.zeigeBuch = () => {
      bild('buch', { reihe: (p, q) => von0bis1(Math.abs(p[q] - bx) / Bu.l) }); w.fund = bild('fund', { id: w.ids.buch }).liste;
      // Die gesuchte Zeile bleibt unauffällig, bis die Antwort feststeht
      const Cb = s.d[4], gelb = STOFF.gelb[3]; w.gelb = w.fund.filter((i) => Math.abs(Cb[i * 4 + 2] - gelb[2]) < .01); w.rot = w.fund.filter((i) => !w.gelb.includes(i));
      if (o.suchen) { w.faerbe(w.gelb, STOFF.papier[3]); w.faerbe(w.rot, STOFF.stein[1]); }
      if (o.namen) { const P = []; z.text(P, 'Adressbuch (DNS)', K.r, K.o - 2, { px: 16, gew: 800, aus: 'rechts' }); s.teil(P, { id: w.ids.buch, zug: .3 }); }
      z.treffer.push({ id: w.ids.buch, name: 'DNS, das Adressbuch im Internet', wert: 'Name rein, Nummer raus', info: 'DNS heißt Domain Name System. Es sind viele Rechner, die zu jedem Namen die Nummer kennen.', d: feld(bx - Bu.l, K.o, K.r, by + 46 * g) });
    };
    w.zeigeServer = () => {
      bild('server', { reihe: hoch(sy, 2 * sh + 40) });
      if (o.namen) { const P = []; z.text(P, 'Server', sx + 2, K.u - 17, { px: 16, gew: 800, aus: 'mitte' }); s.teil(P, { id: w.ids.server, zug: .3 }); }
      z.treffer.push({ id: w.ids.server, name: 'Server', wert: 'Hier liegt die Seite', info: 'Ein Rechner, der immer läuft und die Webseite auf Anfrage verschickt.', d: feld(sx - 44 * g, sy - sh - 10, K.r, K.u) });
    };
    w.zeigeWeg = (k) => {
      const { st, feld: f } = w.weg[k], nah = (x, y) => { let b = 1e9, n = 0; st.forEach((e, i) => { const d = Math.hypot(e.x - x, e.y - y); if (d < b) { b = d; n = i; } }); return [b, n]; };
      bild('weg' + k, { zug: .8, dauer: .7, reihe: (p, q) => nah(p[q], p[q + 1])[1] / st.length });
      const id = w.ids['weg' + k]; if (f) { ebene(0); s.teil(text[k], { id, zug: .4, dauer: .8, reihe: (p, q) => von0bis1((p[q] - f[0]) / 220) }); }
      w.regie.paket(k, id);
      z.treffer.push({ id, name: `Schritt ${k + 1}`, wert: TX[k], info: INFO[k], d: (X, Y) => Math.max(1, Math.min(f ? feld(...f)(X, Y) + 2 : 1e9, nah(X, Y)[0] - 8)) });
    };
    // Die Teilchen der Seite starten nicht als Staub, sondern beim Server
    w.zeigeSeite = (flug) => {
      const T = []; z.text(T, 'Miau!', 7, Ha.titelY, { px: 20, gew: 800, farbe: STOFF.nacht[1] });
      const eins = (n, warten, zug) => {
        const P = n === 'titel' ? aufHandy(T) : R2.teile(n); if (!P.length) return; ebene(n === 'titel' ? 2 : 1);
        const t = s.teil(P, { id: w.ids.handy, spin: 1, zug, dauer: 1.1, reihe: hoch(hy, ph) }), [A, , , Ca, Cb, Z] = s.d; if (!flug || ruhig()) return;
        for (const i of t.liste) { A[i * 3] = sx - 10 + (Math.random() - .5) * 46; A[i * 3 + 1] = sy + (Math.random() - .5) * 46; A[i * 3 + 2] = 0; for (let j = 0; j < 3; j++) Ca[i * 4 + j] = Cb[i * 4 + j]; Ca[i * 4 + 3] = 0; Z[i * 4] += warten; }
      };
      eins('blatt', 0, .5); eins('titel', .7, .3); eins('zeilen', 1, .4); eins('knopf', 1.2, .3); eins('bild', 1.5, .9);
    };
    w.regie = regie(w, ebene); return w;
  }

  // ---------- 4. Regie: ein Paket nach dem anderen hüpft über die Steine ----------
  function regie(w, ebene) {
    const { z } = w, s = z.s, meins = z.treffer, G = [], TAKT = .27; let k = -1, n = 0, dann = 0, alle = false, uhr = 0;
    const was = [['frage'], ['nummer'], ['brief'], ['text', 'foto', 'text', 'foto']], ort = (st) => [st.x, st.y - (w.klein ? 6 : 10)], HOCH = w.klein ? 6 : 10;
    const setze = (p, b, sicht) => { const [, B, , , Cb] = s.d; p.liste.forEach((i, j) => { B[i * 4] = b[0] + p.ab[j][0]; B[i * 4 + 1] = b[1] + p.ab[j][1]; B[i * 4 + 2] = 0; Cb[i * 4 + 3] = sicht; }); [p.x, p.y] = b; s.dirty = true; };
    const geh = (p) => { if (!p.da) return; p.da = false; for (const t of p.liste) s.starten(t, 0, .25); setze(p, [p.x, p.y], 0); };
    const komm = (p, b) => { setze(p, b, 1); p.da = true; const [A, , , Ca, , T] = s.d; p.liste.forEach((t, e) => { A[t * 3] = b[0] + p.ab[e][0]; A[t * 3 + 1] = b[1] + p.ab[e][1]; A[t * 3 + 2] = 0; Ca[t * 4 + 3] = 0; T[t * 4] = s.zeit; T[t * 4 + 1] = .2; }); };
    // Der Motor lenkt jedes Teilchen unterwegs ab. Gesucht ist der Zufallswert, bei dem daraus ein Sprung nach oben wird
    const spring = (p, b, dauer) => {
      const M = s.d[6], fr = (v) => v - Math.floor(v), mx = (p.x + b[0]) / 2, my = (p.y + b[1]) / 2, zt = (s.zeit + dauer / 2) * .6; let best = 1e9, q = 0;
      for (let i = 0; i < 700; i++) { const e = Math.random(), v = e * 6.28318 + zt, m = z.w.wirbel * (.35 + fr(e * 13.7)), f = Math.abs(Math.cos(v + my * .012) * m) + Math.abs(Math.sin(v * 1.3 + mx * .012) * m + HOCH) + Math.abs(fr(e * 7.3) - .3) * 22; if (f < best) { best = f; q = e; } }
      for (const i of p.liste) { M[i * 3] = q; s.starten(i, 0, dauer); } setze(p, b, 1);
    };
    const schlag = () => {
      if (z.treffer !== meins) { clearInterval(uhr); return; }
      const f = G.findIndex((q) => q && q.id === s.fokus); if (f >= 0 && f !== k) { (G[k] || []).forEach(geh); k = f; n = 0; dann = 0; }
      if (k < 0 || s.zeit < dann) return; dann = s.zeit + TAKT;
      const st = w.weg[k].st; let lebt = false;
      G[k].forEach((p, j) => { const i = n - j * 2; if (i > st.length) return; lebt = true; if (i < 0) return; if (i === st.length) { geh(p); if (!k) w.gefunden(); } else if (i) spring(p, ort(st[i]), TAKT * .9); else komm(p, ort(st[0])); });
      n++; if (!lebt) { n = 0; dann = s.zeit + .5; if (f < 0) { if (alle) { k = (k + 1) % 4; if (!k) dann += 1; } else k = -1; } }
    };
    const los = () => { if (!uhr) uhr = setInterval(schlag, 40); };
    return {
      paket(i, id) {
        const c = w.klein ? 1.6 : 2, F = STOFF[w.weg[i].stoff], farbe = { '#': rgb(z.w.grund), 1: F[3], 2: STOFF.papier[4], 3: STOFF.nacht[1], 4: STOFF.himmel[3], 5: STOFF.gelb[3] }, st = w.weg[i].st; G[i] = []; G[i].id = id;
        was[i].forEach((name, j) => {
          const B = BILD[name], P = [], ab = [], b = ort(st[Math.min(st.length - 1, 1 + j * 2)]);
          B.forEach((zl, y) => [...zl].forEach((q, x) => { if (q === '.') return; const d = [(x - zl.length / 2 + .5) * c, (y - B.length / 2 + .5) * c]; ab.push(d); P.push(b[0] + d[0], b[1] + d[1], 0, 0, 0, 0, ...farbe[q], ruhig() ? 1 : 0, c + .3); }));
          ebene(2); G[i].push({ liste: s.teil(P, { id, dauer: .01 }).liste, ab, x: b[0], y: b[1], da: false });
        });
      },
      spiele(i) { if (ruhig()) return; (G[k] || []).forEach(geh); k = i; n = 0; dann = s.zeit + .35; los(); },
      schleife() { if (ruhig()) return; alle = true; if (k < 0) { k = 0; n = 0; dann = s.zeit + 2; } los(); },
    };
  }

  // ---------- 5. Bauplan ----------
  let w;
  window.ANTWORTEN.push(
    {
      id: 'seite', zeile: 'Abläufe, in denen sich etwas bewegt.', welt: 'postweg', frage: 'Was passiert, wenn ich eine Webseite öffne?', worte: ['webseite', 'website', 'internetseite', 'internet'], hinweis: 'Tipp auf einen Schritt, dann läuft er allein',
      bild: { wiegen: .12, halt: [.75, .35], malen: (z) => {
        const h = z.s.mitte[1] - 44, b = Math.min(z.s.W / 2 - 18, h * .9), q = buehne(z, { l: -b, r: b, o: -h + 14, u: h - 6 });
        q.zeigeHandy(); q.zeigeBuch(); q.zeigeServer(); for (let k = 0; k < 4; k++) q.zeigeWeg(k); q.zeigeSeite(false); z.treffer.length = 0; q.regie.schleife();
      } },
      plan: [
        ...L(250, { kopf: { art: 'diagramm', titel: 'So lädt eine Webseite' } }),
        ...L(900, { mal: (z) => { z.s.wiegen = .1; w = buehne(z, { l: z.l, r: z.r, o: z.o, u: z.u }, { namen: true, texte: true, suchen: true }); w.zeigeHandy(); } }),
        ...L(700, { mal: () => w.zeigeBuch() }),
        ...L(300, { satz: 'Dein Handy sucht im Adressbuch die Nummer der Seite.' }),
        ...L(2500, { mal: () => { w.zeigeWeg(0); w.regie.spiele(0); } }, { mal: () => { if (!w.schon) w.gefunden(); w.zeigeWeg(1); w.regie.spiele(1); } }),
        ...L(700, { mal: () => w.zeigeServer() }),
        ...L(300, { satz: 'Damit holt es Text und Bilder beim Server ab.' }),
        ...L(2500, { mal: () => { w.zeigeWeg(2); w.regie.spiele(2); } }),
        ...L(1500, { mal: () => { w.zeigeWeg(3); w.regie.spiele(3); } }),
        ...L(1500, { mal: () => { w.zeigeSeite(true); w.regie.schleife(); } }),
      ],
      mehr: { text: 'Das alles dauert meist nur Sekunden oder weniger. Die Nummer merkt sich dein Handy eine Weile, dann fallen Schritt 1 und 2 weg. Das Bild ist vereinfacht: Vor Schritt 3 vereinbaren Handy und Server noch die Verschlüsselung, und oft liefern mehrere Server eine Seite. Der Name katze.de und die Nummer sind nur Beispiele.', quelle: ['MDN: How the web works', 'https://developer.mozilla.org/en-US/docs/Learn_web_development/Getting_started/Web_standards/How_the_web_works'] },
    },
  );
})();
