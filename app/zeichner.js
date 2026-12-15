/* Zeichner: nimmt einen Bauplan Zeile für Zeile entgegen und setzt jedes Teil sofort um.
   Zeilen: {kopf} {punkt} {balken} {zeile} {knoten} {kante} {koerper} {strom} – Format siehe BAUPLAN.md */
(() => {
  'use strict';
  const WELTEN = {
    galaxie: { grund: '#080b20', tinte: '#eef0ff', leise: '#c6cef2', flaeche: '#171c40', farben: ['#ffcf8a', '#8fb0ff', '#ff9266', '#e9edff', '#6fdcd2', '#c3a0ff'], form: 1, add: true, halo: 8, wirbel: 95 },
    glut:    { grund: '#25060d', tinte: '#ffece6', leise: '#f3c3bd', flaeche: '#421019', farben: ['#ff5347', '#6c9cff', '#ffb59c', '#ffe0cf', '#ff8b5e', '#c98bff'], form: 1, add: true, halo: 6, wirbel: 60 },
    halbton: { grund: '#dfe7e2', tinte: '#14215a', leise: '#34437d', flaeche: '#cbd7d1', farben: ['#1b2f95', '#df3f28', '#0b7a70', '#b87900', '#6a3aa8', '#14215a'], form: 2, add: false, halo: 0, wirbel: 40 },
    natur:   { grund: '#ece3d0', tinte: '#2a2017', leise: '#5d4c3b', flaeche: '#dccfb6', farben: ['#3d7a3c', '#b4431d', '#d88a17', '#7d5234', '#2c6f93', '#2a2017'], form: 2, add: false, halo: 0, wirbel: 40 },
    meer:    { grund: '#05222d', tinte: '#e8fbff', leise: '#a9d4dd', flaeche: '#0c3a49', farben: ['#62d6cb', '#ffb566', '#4f9fe0', '#e8fbff', '#ff8e7a', '#b9a4ff'], form: 2, add: false, halo: 0, wirbel: 55 },
    feuer:   { grund: '#180a08', tinte: '#fff0e2', leise: '#e8c0a6', flaeche: '#37180f', farben: ['#ff7a2e', '#ffc247', '#e0402a', '#93b7cc', '#b9a59b', '#fff0e2'], form: 1, add: true, halo: 6, wirbel: 70 },
    pixel:   { grund: '#07332f', tinte: '#e9fff4', leise: '#bfe6d8', flaeche: '#0f4a43', farben: ['#ffe257', '#55efaa', '#ff9270', '#92dcff', '#f4b6ff', '#e9fff4'], form: 0, add: false, halo: 0, wirbel: 30 },
  };
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  const norm = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };
  const kreuz = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
  const schrift = (px, gew) => `${gew} ${px}px Overpass, sans-serif`;
  const tafel = document.createElement('canvas'), tx = tafel.getContext('2d', { willReadFrequently: true });

  class Zeichner {
    constructor(schwarm) { this.s = schwarm; this.treffer = []; this.art = ''; }
    weltSetzen(name) { const w = this.w = WELTEN[name] || WELTEN.galaxie; this.s.grund = rgb(w.grund); this.s.hell = this.s.grund[0] + this.s.grund[1] + this.s.grund[2] > 1.5; this.s.rand = (this.s.hell ? [.75, .88, 1] : rgb(w.farben[1])).map((v) => v * v); Object.assign(this.s.welt, { form: w.form, add: w.add, halo: w.halo, wirbel: w.wirbel, staub: [...rgb(w.tinte), w.add ? .4 : .3] }); this.s.staubFarbe(); return w; }
    ton(t) { return rgb(typeof t === 'string' && t[0] === '#' ? t : this.w.farben[(t || 0) % this.w.farben.length]); }

    // ---------- Bausteine ----------
    breite(str, px, gew) { tx.font = schrift(px, gew); return tx.measureText(str).width; }
    umbrechen(str, px, gew, max) { const z = []; let a = ''; for (const w of str.split(' ')) { const b = a ? a + ' ' + w : w; if (a && this.breite(b, px, gew) > max) { z.push(a); a = w; } else a = b; } if (a) z.push(a); return z; }
    // Überschrift: Zahl und Einheit bleiben zusammen, zwei Zeilen werden etwa gleich lang
    titelZeilen(str, px, max) {
      const t = str.replace(/([≈~=]) /g, '$1\u00a0').replace(/(\d[\d.,]*) (?=[^\s\d])/g, '$1\u00a0').replace(/ (?=[–-] )/g, '\u00a0'), fest = t.replace(/ ([−+=·|]) /g, '\u00a0$1\u00a0'), passt = fest.split(' ').every((w) => this.breite(w, px, 800) <= max); if (passt && fest !== t) return this.umbrechen(fest, px, 800, max); let z = this.umbrechen(t, px, 800, max); if (z.length !== 2) return z;
      for (let m = max - 12; m > max * .55; m -= 12) { const q = this.umbrechen(t, px, 800, m); if (q.length > 2 || q.some((v) => this.breite(v, px, 800) > max)) break; z = q; } return z;
    }
    // Schrift aus Teilchen; x/y ist die linke obere Ecke (bzw. Mitte/rechts je nach aus)
    text(P, str, x, y, o = {}) {
      let px = o.px || 13; const gew = o.gew || 400, c = o.farbe || rgb(this.w.tinte), al = o.a == null ? 1 : o.a;
      if (o.max) while (px > 9 && this.breite(str, px, gew) > o.max) px -= .5;
      const fein = this.s.N > 60000, st = px < 17 ? (fein ? .5 : .7) : px < 24 ? (fein ? .56 : .85) : fein ? .66 : 1, b = Math.ceil(this.breite(str, px, gew)) + 2, h = Math.ceil(px * 1.3);
      tafel.width = Math.ceil(b / st); tafel.height = Math.ceil(h / st);
      tx.setTransform(1 / st, 0, 0, 1 / st, 0, 0); tx.font = schrift(px, gew); tx.textBaseline = 'alphabetic'; tx.fillStyle = '#000'; tx.fillText(str, 1, px);
      const d = tx.getImageData(0, 0, tafel.width, tafel.height).data, x0 = o.aus === 'mitte' ? x - b / 2 : o.aus === 'rechts' ? x - b : x;
      for (let i = 0; i < tafel.width; i++) for (let j = 0; j < tafel.height; j++) { const a = d[(j * tafel.width + i) * 4 + 3] / 255; if (a > .2) P.push(...(o.anker ? [...o.anker, x0 + i * st, y + j * st, 0] : [x0 + i * st, y + j * st, 0, 0, 0, 0]), c[0], c[1], c[2], Math.min(1, a * 1.25) * al, st * (fein ? 1.36 : 1.45)); }
      return { b, h, px };
    }
    punktlinie(P, x0, y0, x1, y1, c, a, ab = 5, g = 1.5) { const n = Math.max(1, Math.floor(Math.hypot(x1 - x0, y1 - y0) / ab)); for (let i = 0; i <= n; i++) P.push(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, 0, 0, 0, 0, ...c, a, g); }
    // Fläche füllen, je Welt anders: Druckraster, Pixelgitter oder Sternenstaub. dichte(x,y) -> 0..1
    fuellen(P, x0, y0, x1, y1, c, dicht) {
      const f = this.w.form, leer = this.leer || [], dichte = leer.length ? (x, y) => (leer.some((q) => x > q[0] && x < q[2] && y > q[1] && y < q[3]) ? 0 : dicht(x, y)) : dicht;
      if (f === 2) { const r = 4.2; for (let z = Math.ceil(y0 / r * 2); z * r / 2 < y1; z++) for (let i = Math.ceil(x0 / r - (z & 1) / 2), x, y = z * r / 2; (x = (i + (z & 1) / 2) * r) < x1; i++) { const d = dichte(x, y); if (d > .02) P.push(x, y, 0, 0, 0, 0, ...c, 1, .8 + d * 3.6); } }
      else if (f === 0) { const r = 4; for (let y = Math.ceil(y0 / r) * r; y < y1; y += r) for (let x = Math.ceil(x0 / r) * r; x < x1; x += r) { const d = dichte(x, y), m = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5][(Math.round(y / r) & 3) * 4 + (Math.round(x / r) & 3)] / 16; if (d > m) P.push(x, y, 0, 0, 0, 0, ...c, 1, 3.2); } }
      else { const n = (x1 - x0) * (y1 - y0) / 3.2; for (let i = 0; i < n; i++) { const x = x0 + Math.random() * (x1 - x0), y = y0 + Math.random() * (y1 - y0), d = dichte(x, y); if (Math.random() < d) P.push(x, y, (Math.random() - .5) * 8, 0, 0, 0, ...c, .35 + Math.random() * .55, .9 + Math.random() * 1.5); } }
    }

    // ---------- Ablauf ----------
    leeren() { this.s.allesLoesen(); this.treffer = []; this.s.pulsAn = false; this.s.kern = 0; this.s.ur = [0, 0, 0]; this.groesse = null; this.s.fest = false; this.s.vorBild = null; this.s.wiegen = 0; this.s.yaw = 0; this.s.kipp = 0; this.s.drehX = this.s.drehY = 0; this.s.zoom = 1; this.art = ''; this.labels = []; this.sonne = null; this.leer = []; }
    denken(frage) {
      this.leeren(); const P = [], c = [this.ton(0), this.ton(1), this.ton(2)]; this.art = 'denken';
      for (let i = 0; i < 9000; i++) { const t = i / 9000 * 6.283 * 40 + Math.random() * .03, u = t / 40 * 7 + (i % 5) * 1.257 + (Math.random() - .5) * .25, r = 25 * (.82 + .18 * Math.random()), R = 80 + Math.cos(u) * r; P.push(R * Math.cos(t), Math.sin(u) * r, R * Math.sin(t), 0, 0, 0, ...c[i % 3], .7, 1.5); }
      this.s.kipp = .9; const uhr = { t: 0 }; this.s.vorBild = (dt) => { uhr.t += dt; this.s.yaw += dt * .7; this.s.kipp = .9 + .22 * Math.sin(uhr.t * .9); this.s.zoom = 1 + .07 * Math.sin(uhr.t * 2.6); }; this.s.teil(P, { spin: 1, dauer: .8 }); if (!frage) return;
      const f = this.feld, Q = [], kurz = frage.length > 90 ? frage.slice(0, 88).replace(/\s+\S*$/, '') + ' …' : frage; let px = 27, zl; do { zl = this.umbrechen(kurz, px, 800, f.b); px -= 1; } while (zl.length > 3 && px > 17); px += 1;
      zl.slice(0, 4).forEach((t, i) => this.text(Q, t, -f.b / 2, -f.h / 2 + i * px * 1.16, { px, gew: 800, farbe: rgb(this.w.leise) })); this.s.teil(Q, { id: 9998, zug: .5, dauer: .7 });
    }
    zeile(z) { for (const k of ['kopf', 'punkt', 'balken', 'knoten', 'kante', 'koerper', 'strom', 'marke', 'strecke', 'vieleck', 'winkel', 'formel', 'kurve', 'stelle', 'pol', 'kugel', 'mal']) if (z[k]) this[k](z[k]); if (z.zeile) this.reihe(z.zeile); }

    mal(f) { f(this); }
    kopf(k) {
      const f = this.feld; this.leeren(); this.art = k.art; this.k = k; this.i = 0; this.alt = null; this.kn = {}; this.leer = []; this.labels = [];
      this.s.mitte = [f.x + f.b / 2, f.y + f.h / 2];
      const b = f.b / 2, P = []; let px = 29, zl; do { zl = this.titelZeilen(k.titel, px, f.b); px -= 1; } while (zl.length > 2 && px > 19); px += 1;
      let y = -f.h / 2; for (const t of zl) { this.text(P, t, -b, y, { px, gew: 800 }); y += px * 1.16; }
      if (k.unter) { y += 3; this.text(P, k.unter, -b, y, { px: 16, farbe: rgb(this.w.leise), max: f.b }); y += 22; }
      this.s.teil(P, { id: 9999, zug: .5, dauer: .9, reihe: (p, q) => (p[q] + b) / f.b });
      this.o = y + 18; this.u = f.h / 2; this.l = -b; this.r = b;
      if (k.art === 'balken' && k.ki) this.balkenAnfang();
      if (k.art === 'linie') this.achsen();
      if (k.art === 'tabelle') this.spalten();
      if (k.art === 'mathe') this.matheAnfang();
      if (k.art === 'kugeln') this.kugelnAnfang();
      if (k.art === 'funktion') this.funktionAnfang();
      if (k.art === 'modell') { this.s.kipp = k.kipp || 0; this.s.wiegen = k.wiegen == null ? .5 : k.wiegen; this.s.pulsAn = !!k.puls; this.s.yaw = k.yaw || 0; const my = (this.o + this.u) / 2; this.s.mitte = [this.s.mitte[0], this.s.mitte[1] + my]; this.verschieben(-my); this.mass = Math.min(f.b / 2 / (k.breit || 1), (this.u - this.o) / 2 / (k.hoch || 1)); if (k.ki) this.festAnfang(); }
    }
    // Überschrift an die neue Mitte anpassen, wenn das Modell mittig sitzt
    verschieben(dy) { const [A, B, , , , , M] = this.s.d; for (let i = 0; i < this.s.N; i++) { A[i*3+1] += dy; if (B[i*4+3] < .5) B[i*4+1] += dy; } this.s.dirty = true; }

    // ---------- Graph ----------
    achsen() {
      const k = this.k, P = [], le = rgb(this.w.leise); this.gu = this.u - 24; this.go = this.o + 26;
      this.X = (v) => this.l + 4 + (v - k.x[0]) / (k.x[1] - k.x[0]) * (this.r - this.l - 10); this.Y = (v) => this.gu - (v - k.y[0]) / (k.y[1] - k.y[0]) * (this.gu - this.go);
      for (const v of k.stufen || []) { const y = this.Y(v); this.punktlinie(P, this.l, y, this.r, y, le, v === k.y[0] ? .9 : .5, v === k.y[0] ? 2.5 : 6); if (v !== k.y[0]) { const t = this.text(P, v + (k.kurz ? ' ' + k.kurz : ''), this.l + 3, y - 21, { px: 15, farbe: le }); this.leer.push([this.l, y - 22, this.l + t.b + 8, y]); } }
      for (const v of k.marken || []) this.text(P, String(v), Math.max(this.l + 16, Math.min(this.r - 16, this.X(v))), this.gu + 6, { px: 15, farbe: le, aus: 'mitte' });
      this.s.teil(P, { zug: .5, reihe: (p, q) => (p[q] - this.l) / (this.r - this.l) });
    }
    punkt(p) {
      const x = this.X(p.x), y = this.Y(p.y), c = this.ton(0), c2 = this.ton(1), a = this.alt, P = [], id = this.s.naechste++;
      if (a) {
        const L = Math.hypot(x - a.x, y - a.y), n = Math.round(L * 4.2);
        for (let i = 0; i < n; i++) { const t = i / n, q = (Math.random() - .5); P.push(a.x + (x - a.x) * t, a.y + (y - a.y) * t + q * 4.4, 0, 0, 0, 0, ...c, 1, 1.9); }
        this.fuellen(P, a.x, Math.min(a.y, y), x, this.gu, c, (px, py) => { const oben = a.y + (y - a.y) * (px - a.x) / (x - a.x); return py < oben + 3 ? 0 : .08 + .62 * Math.pow(1 - (py - oben) / (this.gu - this.go), 2.2); });
      }
      for (let i = 0; i < 190; i++) { const w = i * 2.4, r = Math.sqrt(i / 190) * (p.ende ? 7.5 : 5); P.push(x + Math.cos(w) * r, y + Math.sin(w) * r, 4, 0, 0, 0, ...c2, 1, 1.7); }
      if (p.ende) this.text(P, p.anzeige, this.r, y - 42, { px: 26, gew: 800, farbe: c2, aus: 'rechts' });
      this.s.teil(P, { id, zug: .45, dauer: .8, reihe: (q, i) => a ? (q[i] - a.x) / (x - a.x) : 0 });
      this.alt = { x, y }; this.treffer.push({ id, name: p.name || String(p.x), wert: p.gross || p.anzeige, info: p.info, d: (X) => Math.abs(X - x) });
    }

    // ---------- Balken ----------
    balkenAnfang() {
      const s = this.s, W = (this.r - this.l) / 2 + 20, H = (this.u - this.o) / 2 + 16, my = (this.o + this.u) / 2; s.fest = true; s.ur = [0, 0, 0]; s.weit = Math.hypot(W, Math.max(Math.abs(this.o), Math.abs(this.u)) + 10);
      if (!s.hell) return; const P = [], g = s.grund, t = rgb(this.w.tinte), c = g.map((v, i) => v * .76 + t[i] * .12), r = 4.2;   // Wand, auf die die Stäbe ihren Schatten als Druckraster werfen
      for (let j = Math.ceil((my - H) / r * 1.155); j * r * .866 < my + H; j++) for (let i = Math.ceil(-W / r) - 1; i * r < W; i++) { const x = (i + (j & 1) / 2) * r, y = j * r * .866, d = Math.min(1, (my + H - Math.abs(y - my) * 0 - y) / 26, (y - my + H) / 26, (W - Math.abs(x)) / 18); if (d > 0) P.push(x, y, -16, 0, 0, 1, ...c, d, r * 1.1); }
      s.teil(P, { id: 9997, spin: 1.2, zug: .6, dauer: .9 });
    }
    stab(b) {
      const k = this.k, n = k.anzahl, platz = (this.u - this.o) / n, h = Math.min(platz, n < 3 ? 150 : 104), i = this.i++, y = this.o + i * h + Math.max(0, (platz - h) * .3), P = [], T = [], id = this.s.naechste++, c = this.ton(b.ton == null ? 0 : b.ton), L = this.r - this.l;
      const br = Math.max(5, L * b.wert / k.max), dick = Math.max(5, Math.min(21, (h - 27) * .36)), R = Math.min(dick, br / 2), zpx = h > 70 ? 21 : 18, zb = this.breite(b.anzeige, zpx, 800), aussen = br + 12 + zb < L, cy = y + 25 + dick, r = R < 8 ? Math.max(1.6, R / 2.2) : Math.max(3.1, R / 5.4);   // Die Länge stimmt immer: Kleines wird zur winzigen Perle, nie zum dicken Ball
      this.text(T, b.name, this.l, y - 2, { px: 17, max: aussen ? L : L - zb - 14 }); this.text(T, b.anzeige, aussen ? this.l + br + 11 : this.r, aussen ? cy - zpx * .62 : y - 3, { px: zpx, gew: 800, aus: aussen ? undefined : 'rechts' });
      for (let x = r * .5, q = 0; x < br; x += r * .866, q++) {   // Stab mit runden Enden: Ringe aus Perlen, nur die sichtbare Vorderseite
        const e = x < R ? R - x : x > br - R ? x - br + R : 0, ra = Math.sqrt(Math.max(0, R * R - e * e)), m = Math.max(1, Math.round(Math.PI * ra / r)); for (let j = 0; j < m; j++) { const w = (j + .5 + (q & 1 ? .25 : -.25)) / m * Math.PI, ny = -Math.cos(w) * ra / R, nz = Math.sin(w) * ra / R, nx = (x < R ? -e : x > br - R ? e : 0) / R, f = .95 + Math.random() * .1; P.push(this.l + x, cy + ny * R, nz * R, nx, ny, nz, c[0] * f, c[1] * f, c[2] * f, 1, r * 1.16); }
      }
      this.s.teil(T, { id, zug: .3, dauer: .7 }); this.s.teil(P, { id, spin: 1, zug: .8, dauer: .8, reihe: (q, j) => (q[j] - this.l) / L });
      this.treffer.push({ id, name: b.name, wert: b.gross || b.anzeige, info: b.info, d: (X, Y) => (Y > y - 6 && Y < y + h - 6 ? 0 : 999) });
    }
    balken(b) {
      if (this.k.ki) { this.stab(b); return; }
      const k = this.k, n = k.anzahl, platz = (this.u - this.o) / n, h = Math.min(platz, 88), i = this.i++, y = this.o + i * h, P = [], id = this.s.naechste++, c = this.ton(b.ton == null ? 0 : b.ton);
      const bh = Math.max(9, Math.min(34, h - 34)), br = Math.max(3, (this.r - this.l) * b.wert / k.max);
      const w = this.text(P, b.anzeige, this.r, y - 2, { px: 17, gew: 800, aus: 'rechts' }); this.text(P, b.name, this.l, y - 2, { px: 17, max: this.r - this.l - w.b - 10 });
      this.fuellen(P, this.l, y + 24, this.l + br, y + 24 + bh, c, (x) => .42 + .58 * (x - this.l) / br);
      if (this.w.form === 1) this.fuellen(P, this.l, y + 24, this.l + br, y + 24 + bh, c, () => .55);
      this.s.teil(P, { id, zug: .7, dauer: .9, reihe: (q, j) => (q[j] - this.l) / (this.r - this.l) });
      this.treffer.push({ id, name: b.name, wert: b.gross || b.anzeige, info: b.info, d: (X, Y) => (Y > y - 6 && Y < y + h - 6 ? 0 : 999) });
    }

    // ---------- Tabelle ----------
    spalten() {
      const k = this.k, n = k.spalten.length, P = [], b = (this.r - this.l) / n; this.sb = b;
      k.spalten.forEach((s, i) => this.text(P, s, this.l + b * i + (i ? 8 : 0), this.o, { px: 17, gew: 800, farbe: this.ton(i), max: b - 12 }));
      this.zo = this.o + 32; this.zh = Math.min(92, (this.u - this.zo) / k.zeilen); this.s.teil(P, { zug: .4 });
    }
    reihe(z) {
      const y = this.zo + this.i++ * this.zh, P = []; this.punktlinie(P, this.l, y, this.r, y, rgb(this.w.leise), .8, 5, 1.6);
      this.text(P, z.name, this.l, y + 6, { px: 15, farbe: rgb(this.w.leise) }); this.s.teil(P, { zug: .3, reihe: (q, j) => (q[j] - this.l) / (this.r - this.l) });
      z.werte.forEach((v, i) => {
        const Q = [], id = this.s.naechste++, x = this.l + this.sb * i + (i ? 8 : 0), g = z.best === i;
        this.text(Q, v, x, y + 25, { px: 22, gew: g ? 800 : 400, farbe: g ? this.ton(i) : z.best == null ? undefined : rgb(this.w.leise), max: this.sb - 12 });
        if (z.skala) { const B = this.sb - 16, w = Math.max(4, B * z.skala[i] / Math.max(...z.skala)), yb = y + Math.min(58, this.zh - 15); this.punktlinie(Q, x, yb + 4, x + B, yb + 4, rgb(this.w.leise), .45, 6, 1.5); this.fuellen(Q, x, yb - 1, x + w, yb + 11, this.ton(i), () => (z.best == null || g ? 1 : .55)); }
        this.s.teil(Q, { id, zug: .25, dauer: .9 });
        this.treffer.push({ id, name: `${this.k.spalten[i]}: ${z.name}`, wert: (z.gross || z.werte)[i], info: z.info, d: (X, Y) => (X > x - 8 && X < x + this.sb - 8 && Y > y && Y < y + this.zh ? 0 : 999) });
      });
    }

    // ---------- Diagramm ----------
    knoten(k) {
      const P = [], id = this.s.naechste++, c = this.ton(k.ton), px = 17, b = Math.max(84, this.breite(k.name, px, 800) + 34), h = 46;
      const x = Math.max(this.l + b / 2, Math.min(this.r - b / 2, this.l + (this.r - this.l) * k.x)), y = this.o + h / 2 + (this.u - this.o - h) * k.y;
      const r = this.w.form === 0 ? 4 : 23, drin = (X, Y) => { const dx = Math.max(0, Math.abs(X - x) - b / 2 + r), dy = Math.max(0, Math.abs(Y - y) - h / 2 + r); return dx || dy ? Math.hypot(dx, dy) - r : Math.max(Math.abs(X - x) - b / 2, Math.abs(Y - y) - h / 2); };
      this.fuellen(P, x - b / 2, y - h / 2, x + b / 2, y + h / 2, c, (X, Y) => { const d = drin(X, Y); return d > 0 ? 0 : d > -5 ? 1 : (Math.abs(Y - y) < 13 && Math.abs(X - x) < b / 2 - 10 ? 0 : .1); });
      this.text(P, k.name, x, y - 12, { px, gew: 800, aus: 'mitte' });
      this.s.teil(P, { id, zug: .35, dauer: 1 }); this.kn[k.id] = { x, y, b, h };
      this.treffer.push({ id, name: 'Station', wert: k.name, info: k.info, d: (X, Y) => Math.max(0, drin(X, Y)) });
    }
    kante(k) {
      const a = this.kn[k.von], b = this.kn[k.nach]; if (!a || !b) return; const c = this.ton(k.ton), id = this.s.naechste++, dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy), v = k.versatz || 0;
      const rand = (n, s) => Math.min((n.b / 2 + 5) / Math.max(.01, Math.abs(dx / L)), (n.h / 2 + 5) / Math.max(.01, Math.abs(dy / L))) * s, ra = rand(a, 1), rb = rand(b, 1);
      const nx = -dy / L * v, ny = dx / L * v, A = [a.x + dx / L * ra + nx, a.y + dy / L * ra + ny, 0], B = [b.x - dx / L * rb + nx, b.y - dy / L * rb + ny, 0], P = [];
      this.punktlinie(P, A[0], A[1], B[0], B[1], c, .75, 4, 1.8); const w = Math.atan2(B[1] - A[1], B[0] - A[0]); for (const s of [-1, 1]) this.punktlinie(P, B[0], B[1], B[0] - Math.cos(w + s * .5) * 11, B[1] - Math.sin(w + s * .5) * 11, c, 1, 1.8, 2.2);
      if (k.text) { const mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2, re = k.seite !== 'links', platz = (re ? this.r - mx : mx - this.l) - 17, zl = this.umbrechen(k.text, 15, 400, platz); zl.forEach((t, i) => this.text(P, t, mx + (re ? 17 : -17), my + (i - zl.length / 2) * 19, { px: 15, max: platz, aus: re ? 'links' : 'rechts' })); }
      this.s.teil(P, { id, zug: .5, reihe: (q, j) => Math.min(1, Math.hypot(q[j] - A[0], q[j+1] - A[1]) / L) });
      this.s.fluss(A, B, 46, [...c, 1], this.w.form === 0 ? 4 : 3, .42, { id, warten: .9 });
      this.treffer.push({ id, name: k.schritt ? `Schritt ${k.schritt}` : 'Verbindung', wert: k.text || '', info: k.info, d: (X, Y) => { const t = Math.max(0, Math.min(1, ((X - A[0]) * (B[0] - A[0]) + (Y - A[1]) * (B[1] - A[1])) / ((B[0] - A[0]) ** 2 + (B[1] - A[1]) ** 2 || 1))); return 14 + Math.hypot(X - A[0] - t * (B[0] - A[0]), Y - A[1] - t * (B[1] - A[1])) * .7; } });
    }

    // ---------- 3D ----------
    pfad(pts, n) {   // weiche Kurve durch die Stützpunkte
      const a = [], m = pts.length - 1; for (let i = 0; i <= n; i++) { const t = i / n * m, j = Math.min(m - 1, Math.floor(t)), f = t - j, g = (q) => pts[Math.max(0, Math.min(m, q))], [p0, p1, p2, p3] = [g(j - 1), g(j), g(j + 1), g(j + 2)]; a.push([0, 1, 2].map((d) => .5 * (2 * p1[d] + (p2[d] - p0[d]) * f + (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * f * f + (3 * p1[d] - p0[d] - 3 * p2[d] + p3[d]) * f * f * f))); } return a;
    }
    drinnen(q, m, x, y, z) { const a = Array.isArray(q.r) ? q.r : [q.r, q.r, q.r], w = q.dreh || 0, p = q.pos || [0, 0, 0], X = x / m - p[0], Y = y / m - p[1], c = Math.cos(w), s = Math.sin(w); return Math.hypot((X * c + Y * s) / a[0], (Y * c - X * s) / a[1], (z / m - p[2]) / a[2]) < .97; }
    koerper(k) {
      const P = [], m = this.mass, c = this.ton(k.ton), c2 = k.ton2 == null ? c : this.ton(k.ton2), id = this.s.naechste++, pos = (k.pos || [0, 0, 0]).map((v) => v * m), g = (this.w.form === 0 ? 2.2 : 1.7) * (k.korn || 1), hell = k.hell || .85;
      let mitte = pos, rad = 20, bahn = null; const w = (k.dreh || 0), cw = Math.cos(w), sw = Math.sin(w);
      if (k.form === 'kugel') {
        const [a, b, d] = (Array.isArray(k.r) ? k.r : [k.r, k.r, k.r]).map((v) => v * m), n = Math.round(Math.max(160, Math.min(9000, 12.57 * Math.pow((Math.pow(a*b,1.6) + Math.pow(a*d,1.6) + Math.pow(b*d,1.6)) / 3, .625) / (k.licht || 3.4)))); rad = Math.max(a, b);
        for (let i = 0; i < n; i++) { const y = 1 - 2 * (i + .5) / n, r = Math.sqrt(1 - y * y), th = i * 2.39996, x = Math.cos(th) * r, z = Math.sin(th) * r, sp = k.spitz ? 1 - k.spitz * Math.max(0, y) : 1, X = x * a * sp, Y = y * b, N = norm([x / a, y / b, z / d]);
          const band = k.baender ? .5 + .5 * Math.sin(y * k.baender + Math.sin(th * 2) * .25) : 0, col = c.map((v, j) => v + (c2[j] - v) * band);
          P.push(pos[0] + X * cw - Y * sw, pos[1] + X * sw + Y * cw, pos[2] + z * d * sp, ...(k.leuchtet ? [0, 0, 0] : [N[0] * cw - N[1] * sw, N[0] * sw + N[1] * cw, N[2]]), ...col, hell, g); }
      } else if (k.form === 'ring') {
        const r1 = k.r[0] * m, r2 = k.r[1] * m, n = Math.min(5000, Math.max(120, 3.14 * (r2 * r2 - r1 * r1) / 4 + r2 * 1.4)), kp = k.kipp || 0; rad = r2;
        for (let i = 0; i < n; i++) { const t = i / n * 6.2832, r = r1 + (r2 - r1) * Math.sqrt(Math.random()), x = Math.cos(t) * r, z = Math.sin(t) * r; P.push(pos[0] + x, pos[1] + z * Math.sin(kp), pos[2] + z * Math.cos(kp), 0, 0, 0, ...c, hell, g * (k.fein || 1)); }
      } else if (k.form === 'rohr') {
        const q = this.pfad(k.pfad.map((v) => v.map((z) => z * m)), 60), R = k.r * m; bahn = q.filter((_, i) => i % 3 === 0); let L = 0; for (let i = 1; i < q.length; i++) L += Math.hypot(...q[i].map((v, j) => v - q[i-1][j])); mitte = q[k.punkt == null ? 30 : Math.round(k.punkt * 60)]; rad = R;
        const n = Math.min(8000, 6.283 * R * L / 3.2); for (let i = 0; i < n; i++) { const t = i / n * 59.99, j = Math.floor(t), f = t - j, T = norm(q[j+1].map((v, d) => v - q[j][d])), U = norm(kreuz(T, Math.abs(T[2]) > .9 ? [1, 0, 0] : [0, 0, 1])), V = kreuz(T, U), ph = i * 2.39996, N = U.map((v, d) => v * Math.cos(ph) + V[d] * Math.sin(ph)), e = R * (k.r2 ? 1 + (k.r2 / k.r - 1) * t / 60 : 1); P.push(...q[j].map((v, d) => v + (q[j+1][d] - v) * f + N[d] * e), ...N, ...c, hell, g); }
      } else {   // zylinder, kegel, kasten
        const [a, b, d] = (Array.isArray(k.r) ? k.r : [k.r, k.r, k.r]).map((v) => v * m), n = Math.min(8000, 8 * (a*b + b*d + a*d) / 3.4); rad = Math.max(a, b);
        for (let i = 0; i < n; i++) { let x, y, z, N; if (k.form === 'kasten') { const s = Math.random() * (a*b + b*d + a*d), v = Math.random() < .5 ? -1 : 1, p = Math.random() * 2 - 1, q = Math.random() * 2 - 1; [x, y, z, N] = s < a*b ? [p*a, q*b, v*d, [0,0,v]] : s < a*b + b*d ? [v*a, p*b, q*d, [v,0,0]] : [p*a, v*b, q*d, [0,v,0]]; }
          else { const th = i * 2.39996, h = Math.random() * 2 - 1, e = k.form === 'kegel' ? (h + 1) / 2 : 1; x = Math.cos(th) * a * e; z = Math.sin(th) * d * e; y = h * b; N = norm([Math.cos(th), k.form === 'kegel' ? -a / b / 2 : 0, Math.sin(th)]); }
          P.push(pos[0] + x * cw - y * sw, pos[1] + x * sw + y * cw, pos[2] + z, N[0]*cw - N[1]*sw, N[0]*sw + N[1]*cw, N[2], ...c, hell, g); }
      }
      // Wo sich Körper durchdringen, bleibt nur die Außenhaut
      if (k.schnitt) { let j = 0; for (let i = 0; i < P.length; i += 11) if (!k.schnitt.some((q) => this.drinnen(q, m, P[i], P[i+1], P[i+2]))) { for (let e = 0; e < 11; e++) P[j + e] = P[i + e]; j += 11; } P.length = j; }
      if (k.kern) this.s.kern = rad * .99;
      let y0 = 1e9, y1 = -1e9; for (let i = 1; i < P.length; i += 11) { if (P[i] < y0) y0 = P[i]; if (P[i] > y1) y1 = P[i]; }
      this.s.teil(P, { id, spin: 1, zug: k.form === 'rohr' || k.form === 'ring' ? .9 : .5, dauer: 1.1, reihe: k.form === 'rohr' || k.form === 'ring' ? undefined : (q, j) => (q[j+1] - y0) / (y1 - y0 || 1) });
      if (k.label) { const T = [], o = k.labelPos || [0, rad * (k.labelWeit || 1) + 5], t = this.text(T, k.label, o[0], o[1], { px: k.labelPx || 15, gew: 400, aus: 'mitte', anker: mitte }), q = this.s.teil(T, { id, spin: 2, zug: .2, dauer: .9 }); this.labels.push({ liste: q.liste, anker: mitte, o, b: t.b, h: 17, an: true, alpha: q.liste.map((i) => this.s.d[4][i * 4 + 3]) }); }
      if (k.leuchtet) this.sonne = { mitte, rad };
      if (k.name) this.treffer.push({ id, name: k.name, wert: k.wert || k.name, info: k.info, d: (X, Y) => {
        const x = X + this.s.mitte[0], y = Y + this.s.mitte[1], R = (bahn ? k.r * m : rad * (Array.isArray(k.r) ? .88 : 1)) * this.s.zoom; let best = 1e9;
        for (const p of bahn || [mitte]) { const q = this.s.schirm(...p), e = Math.hypot(x - q[0], y - q[1]); best = Math.min(best, e <= R + 2 ? -200 - q[2] - Math.sqrt(Math.max(0, R * R - e * e)) : e - R + 12); }
        return best; } });
    }
    strom(k) { const m = this.mass, q = this.pfad(k.pfad.map((v) => v.map((z) => z * m)), k.stuecke || 10), id = this.s.naechste++; for (let i = 0; i < q.length - 1; i++) this.s.fluss(q[i], q[i+1], k.menge || 10, [...this.ton(k.ton), 1], 3, 1.3, { spin: 1, id, warten: i * .08 }); }

    // Beschriftungen, die sich beim Drehen überdecken würden, treten zurück
    labelsPruefen() {
      const belegt = this.sonne ? [(() => { const q = this.s.schirm(...this.sonne.mitte), r = this.sonne.rad * this.s.zoom * .8; return [q[0] - r, q[1] - r, q[0] + r, q[1] + r]; })()] : [], Cb = this.s.d[4];
      for (const l of [...this.labels].reverse()) {
        const q = this.s.schirm(...l.anker), x = q[0] + l.o[0], y = q[1] + l.o[1], k = [x - l.b / 2, y, x + l.b / 2, y + l.h];
        const an = k[0] > 2 && k[2] < this.s.W - 2 && !belegt.some((b) => k[0] < b[2] + 3 && k[2] > b[0] - 3 && k[1] < b[3] && k[3] > b[1]);
        if (an) belegt.push(k); if (an === l.an) continue;
        l.an = an; l.liste.forEach((i, j) => { Cb[i * 4 + 3] = an ? l.alpha[j] : 0; }); this.s.dirty = true;
      }
    }

    // ---------- Kugeln im echten Größenverhältnis ----------
    kugelnAnfang() {
      const k = this.k, B = this.r - this.l, H = this.u - this.o, text = 44, eng = 74; let m = B * .5 / k.groessen[0], R;
      for (;; m *= .97) { R = [[]]; let b = 0; k.groessen.forEach((g, i) => { const w = Math.max(eng, g * m + 14); if (b + w > B + 1 && R[R.length - 1].length) { R.push([]); b = 0; } R[R.length - 1].push({ i, w, d: g * m }); b += w; }); if (R.reduce((s, z) => s + z[0].d + text, 0) + (R.length - 1) * 12 <= H) break; }
      const luft = (H - R.reduce((s, z) => s + z[0].d + text, 0)) / R.length; this.kg = []; let y = this.o + luft / 2;
      for (const z of R) { const rest = (B - z.reduce((s, q) => s + q.w, 0)) / z.length; let x = this.l; for (const q of z) { this.kg[q.i] = { x: x + (q.w + rest) / 2, y: y + z[0].d - q.d / 2, r: q.d / 2, t: y + z[0].d + 6 }; x += q.w + rest; } y += z[0].d + text + luft; }
    }
    kugel(k) {
      const g = this.kg[this.i++], P = [], id = this.s.naechste++, c = this.ton(k.ton), c2 = k.ton2 == null ? c : this.ton(k.ton2), n = Math.max(40, Math.min(9000, 2 * Math.PI * g.r * g.r / 2.1));
      for (let i = 0; i < n; i++) {
        const z = (i + .5) / n, w = i * 2.39996, e = Math.sqrt(1 - z * z), x = Math.cos(w) * e, y = Math.sin(w) * e, licht = Math.max(.1, x * -.45 + y * -.5 + z * .74);
        const band = k.baender ? .5 + .5 * Math.sin((y + x * .12) * k.baender + Math.sin(x * 5) * .25) : 0;
        P.push(g.x + x * g.r, g.y + y * g.r, 0, 0, 0, 0, ...c.map((v, j) => v + (c2[j] - v) * band), licht, g.r < 12 ? 1.5 : 1.8);
      }
      if (k.ring) for (let i = 0; i < 2600; i++) { const w = Math.random() * 6.2832, e = g.r * (1.25 + Math.random() * .42), x = Math.cos(w) * e, y = Math.sin(w) * e * .24; if (y < 0 && Math.hypot(x, y) < g.r) continue; P.push(g.x + x, g.y + y - x * .1, 0, 0, 0, 0, ...this.ton(3), .6, 1.4); }
      this.s.teil(P, { id, zug: .5, dauer: 1, reihe: (q, j) => (q[j + 1] - g.y + g.r) / (2 * g.r) });
      const T = []; this.text(T, k.name, g.x, g.t, { px: 16, gew: 800, aus: 'mitte' }); this.text(T, k.anzeige, g.x, g.t + 18, { px: 15, aus: 'mitte', farbe: rgb(this.w.leise) }); this.s.teil(T, { id, zug: .3, dauer: .9 });
      this.treffer.push({ id, name: k.name, wert: k.gross, info: k.info, d: (X, Y) => (Math.abs(X - g.x) < 40 && Y > g.t && Y < g.t + 38 ? 0 : Math.max(0, Math.hypot(X - g.x, Y - g.y) - g.r)) });
    }

    treffen(x, y) { const X = x - this.s.mitte[0], Y = y - this.s.mitte[1]; let b = null, bd = 46; for (const t of this.treffer) { const d = t.d(X, Y); if (d < bd) { bd = d; b = t; } } return b; }
  }
  window.Zeichner = Zeichner; window.WELTEN = WELTEN;
})();
