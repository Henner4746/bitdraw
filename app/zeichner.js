/* Zeichner: nimmt einen Bauplan Zeile für Zeile entgegen und setzt jedes Teil sofort um.
   Zeilen: {kopf} {punkt} {balken} {zeile} {knoten} {kante} {koerper} {strom} – Format siehe BAUPLAN.md */
(() => {
  'use strict';
  const WELTEN = {
    galaxie: { hof: '#5470ff', grund: '#080b20', tinte: '#eef0ff', leise: '#c6cef2', flaeche: '#171c40', farben: ['#ffcf8a', '#8fb0ff', '#ff9266', '#e9edff', '#6fdcd2', '#c3a0ff'], form: 1, add: true, halo: 8, wirbel: 95 },
    glut:    { hof: '#ff3d55', grund: '#25060d', tinte: '#ffece6', leise: '#f3c3bd', flaeche: '#421019', farben: ['#ff5347', '#6c9cff', '#ffb59c', '#ffe0cf', '#ff8b5e', '#c98bff'], form: 1, add: true, halo: 6, wirbel: 60 },
    halbton: { grund: '#dfe7e2', tinte: '#14215a', leise: '#34437d', flaeche: '#cbd7d1', farben: ['#1b2f95', '#df3f28', '#0b7a70', '#b87900', '#6a3aa8', '#14215a'], form: 2, add: false, halo: 0, wirbel: 40 },
    natur:   { grund: '#ece3d0', tinte: '#2a2017', leise: '#5d4c3b', flaeche: '#dccfb6', farben: ['#3d7a3c', '#b4431d', '#d88a17', '#7d5234', '#2c6f93', '#2a2017'], form: 2, add: false, halo: 0, wirbel: 40 },
    meer:    { hof: '#17a3c9', grund: '#05222d', tinte: '#e8fbff', leise: '#a9d4dd', flaeche: '#0c3a49', farben: ['#62d6cb', '#ffb566', '#4f9fe0', '#e8fbff', '#ff8e7a', '#b9a4ff'], form: 2, add: false, halo: 0, wirbel: 55 },
    feuer:   { hof: '#ff5a1f', grund: '#180a08', tinte: '#fff0e2', leise: '#e8c0a6', flaeche: '#37180f', farben: ['#ff7a2e', '#ffc247', '#e0402a', '#93b7cc', '#b9a59b', '#fff0e2'], form: 1, add: true, halo: 6, wirbel: 70 },
    foto:    { grund: '#0c0e14', tinte: '#f4f5fa', leise: '#c3c8d8', flaeche: '#1d212d', farben: ['#ffcf8a', '#8fb0ff', '#ff9266', '#f4f5fa', '#6fdcd2', '#c3a0ff'], form: 2, add: false, halo: 0, wirbel: 80 },
    wald:    { hof: '#22b060', grund: '#06130d', tinte: '#f1fbe9', leise: '#b9d3b4', flaeche: '#12301f', farben: ['#7fe08a', '#ff8d5c', '#ffcc66', '#cfa277', '#6fc8ff', '#f1fbe9'], form: 2, add: false, halo: 0, wirbel: 60 },
    antike:  { hof: '#e08a1e', grund: '#170e05', tinte: '#fff4dd', leise: '#dfc59a', flaeche: '#372410', farben: ['#ffc861', '#ff8a4c', '#e6d3a8', '#7fc9c0', '#d96a4a', '#fff4dd'], form: 2, add: false, halo: 0, wirbel: 60 },
    beere:   { hof: '#c22a9a', grund: '#1a0618', tinte: '#ffeefa', leise: '#e6b8db', flaeche: '#3d1238', farben: ['#ff8ad1', '#ffc15a', '#a6f06a', '#ffeefa', '#ff6a6a', '#b59bff'], form: 2, add: false, halo: 0, wirbel: 60 },
    tafel:   { hof: '#3a62ff', grund: '#070b24', tinte: '#f2f5ff', leise: '#b4c0ef', flaeche: '#161d4a', farben: ['#6ea8ff', '#ff6f61', '#3fe0c0', '#ffc53d', '#c79bff', '#f2f5ff'], form: 2, add: false, halo: 0, wirbel: 60 },
    pixel:   { hof: '#17c08c', grund: '#07332f', tinte: '#e9fff4', leise: '#bfe6d8', flaeche: '#0f4a43', farben: ['#ffe257', '#55efaa', '#ff9270', '#92dcff', '#f4b6ff', '#e9fff4'], form: 0, add: false, halo: 0, wirbel: 30 },
  };
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  const norm = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };
  const kreuz = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
  const schrift = (px, gew) => `${gew} ${px}px Overpass, sans-serif`;
  const tafel = document.createElement('canvas'), tx = tafel.getContext('2d', { willReadFrequently: true });

  // Papier: Jede dunkle Welt hat eine helle Schwester. Grund und Tinte kommen aus ihrem Lichthof, die Farben werden so weit abgedunkelt, bis sie auf Papier gut lesbar sind.
  const hex = (c) => '#' + c.map((v) => Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16).padStart(2, '0')).join(''), hellwert = (c) => .3 * c[0] + .59 * c[1] + .11 * c[2], papierWelten = new Map();
  // Auf Papier muss jede Schrift dunkel genug sein: Weiß wird Tinte, helle Farben werden satter und dunkler
  const lesbar = (c, tinte, grund) => { if (hellwert(c) <= .46 || Math.max(...c.map((v, i) => Math.abs(v - grund[i]))) < .012) return c;   // Schrift in der Farbe des Papiers steht auf dunklen Flächen
    if (Math.max(...c) - Math.min(...c) < .16) return tinte; let q = c.slice(), n = 0; while (hellwert(q) > .4 && n++ < 40) { const m = hellwert(q); q = q.map((v) => Math.max(0, (v + (v - m) * .06) * .95)); } return q; };
  function papier(w) {
    if (hellwert(rgb(w.grund)) > .5) return w; if (papierWelten.has(w)) return papierWelten.get(w); const h = rgb(w.hof || w.farben[1]), zu = (c, z, t) => c.map((v, i) => v + (z[i] - v) * t), tinte = zu(h, [0, 0, .04], .82), dunkler = (c) => { let q = c.slice(), n = 0; while (hellwert(q) > .36 && n++ < 30) { const m = hellwert(q); q = q.map((v) => Math.max(0, (v + (v - m) * .06) * .94)); } return q; };
    const p = { ...w, grund: hex(zu(h, [.97, .96, .93], .86)), tinte: hex(tinte), leise: hex(zu(tinte, h, .32)), flaeche: hex(zu(h, [.95, .94, .9], .74)), farben: w.farben.map((f) => (hellwert(rgb(f)) > .86 ? hex(tinte) : hex(dunkler(rgb(f))))), form: 2, add: false, halo: 0 }; papierWelten.set(w, p); return p;
  }

  class Zeichner {
    constructor(schwarm) { this.s = schwarm; this.treffer = []; this.art = ''; }
    weltSetzen(name) { const dunkel = { natur: 'wald', halbton: 'tafel', mathe: 'tafel' }; if (dunkel[name] && !Zeichner.hell) name = dunkel[name]; const w = this.w = Zeichner.hell && (!WELTEN[name] || ['galaxie', 'glut', 'meer', 'feuer', 'pixel', 'antike', 'beere', 'weltraum', 'herz', 'funk', 'postweg'].includes(name)) ? papier(WELTEN[name] || WELTEN.galaxie) : WELTEN[name] || WELTEN.galaxie; this.s.grund = rgb(w.grund); this.s.hell = this.s.grund[0] + this.s.grund[1] + this.s.grund[2] > 1.5; this.s.rand = (this.s.hell ? [.75, .88, 1] : rgb(w.farben[1])).map((v) => v * v * (this.s.hell ? 1 : 1.7)); this.s.glut = rgb(w.farben[0]).map((v) => v * v); const a = rgb(w.farben[0]), b = rgb(w.farben[1]); this.s.lichtZiel = this.s.hell ? [0, 0, 0] : (w.hof ? rgb(w.hof) : b).map((v) => Math.pow(v, 1.5) * .24); void a; Object.assign(this.s.welt, { form: w.form, add: w.add, halo: w.halo, wirbel: w.wirbel, staub: [...rgb(w.tinte), w.add ? .4 : .3] }); this.s.staubFarbe(); return w; }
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
      let px = o.px || 13; const gew = o.gew || 400, c = this.s.hell ? lesbar(o.farbe || rgb(this.w.tinte), rgb(this.w.tinte), this.s.grund) : o.farbe || rgb(this.w.tinte), al = o.a == null ? 1 : o.a;
      if (o.max) while (px > 9 && this.breite(str, px, gew) > o.max) px -= .5;
      const fein = this.s.N > 60000, st = px < 17 ? (fein ? .5 : .7) : px < 24 ? (fein ? .56 : .85) : fein ? .66 : 1, b = Math.ceil(this.breite(str, px, gew)) + 2, h = Math.ceil(px * 1.3);
      tafel.width = Math.ceil(b / st); tafel.height = Math.ceil(h / st);
      tx.setTransform(1 / st, 0, 0, 1 / st, 0, 0); tx.font = schrift(px, gew); tx.textBaseline = 'alphabetic'; tx.fillStyle = '#000'; tx.fillText(str, 1, px);
      const d = tx.getImageData(0, 0, tafel.width, tafel.height).data, x0 = o.aus === 'mitte' ? x - b / 2 : o.aus === 'rechts' ? x - b : x;
      for (let i = 0; i < tafel.width; i++) for (let j = 0; j < tafel.height; j++) { const a = d[(j * tafel.width + i) * 4 + 3] / 255; if (a > .2) P.push(...(o.anker ? [...o.anker, x0 + i * st, y + j * st, 0] : [x0 + i * st, y + j * st, 0, 0, 0, 0]), c[0], c[1], c[2], Math.min(1, a * 1.25) * al, Math.max(st * (fein ? 1.36 : 1.45), (px < 17 ? 1.5 : 1.95) / (this.s.dpr || 2))); }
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

    // ---------- Auftakt: der Name aus Teilchen, mit Tiefe, die Kamera schwingt herum ----------
    auftakt() {
      this.leeren(); this.art = 'auftakt'; const s = this.s, P = [], px = Math.min(84, s.W * .205); this.text(P, 'BitDraw', 0, -px * .62, { px, gew: 800, aus: 'mitte' }); const Q = [], b = this.breite('BitDraw', px, 800) / 2, c = [this.ton(1), this.ton(0), this.ton(2)];
      for (let i = 0; i < P.length; i += 11) { const u = Math.max(0, Math.min(1.999, (P[i] / b + 1))), j = Math.floor(u), f = u - j, q = c[j].map((v, k) => v + (c[j + 1 > 2 ? 2 : j + 1][k] - v) * f); for (let k = 0; k < 3; k++) { if (k && (i / 11) % 3) continue; const tief = k * 9; Q.push(P[i], P[i + 1], 8 - tief, 0, 0, 0, ...(k ? q.map((v) => v * (.62 - k * .16)) : q.map((v) => v + (1 - v) * .42)), P[i + 9] * (k ? .55 : 1), P[i + 10]); } }
      s.teil(Q, { id: 1, spin: 1, zug: .55, dauer: .75, reihe: (p, i) => (p[i] + b) / (2 * b) }); let t = 0; s.yaw = -.95; s.kipp = .28; s.zoom = 1.35; s.vorBild = (dt) => { t += dt; const e = 1 - Math.pow(1 - Math.min(1, t / 1.5), 4); s.yaw = -.95 * (1 - e) + .1 * Math.max(0, t - 1.5); s.kipp = .28 * (1 - e); s.zoom = 1.35 - .35 * e; };
    }
    // ---------- Ablauf ----------
    leeren(halten) { this.ein = 0; this.s.streu = 0; this.s.knallZiel = 0; this.s.knallHalt = false; this.zerlegt = null; this.s.leben = []; this.s.lebZiel = 1; this.s.boden = null; this.s.schein = null; this.s.titelZiel = 1; this.menge = null; this.reise = null; this.s.saumOben = 0; this.s.feld = [0, 0, 0, 0]; this.s.punkt = 1; this.kreisel = null; this.drehungen = null; this.s.pulsHz = 0; this.formen = null; this.lebend = []; this.ziffern = []; this.R = null; this.reglerNeu = false; this.kasten = null; this.boden = false; this.urZiel = null; this.zoomZiel = 0; this.s.scharfZiel = 0; this.s.allesLoesen(halten); this.treffer = []; this.s.pulsAn = false; this.motiv = null; this.s.kern = 0; this.s.ur = [0, 0, 0]; this.groesse = null; this.s.fest = false; this.s.vorBild = null; this.s.wiegen = 0; this.s.yaw = 0; this.s.kipp = 0; this.s.kamY = this.s.kamX = 0; this.auf = null; this.s.drehX = this.s.drehY = 0; this.s.zoom = 1; this.art = ''; this.labels = []; this.sonne = null; this.leer = []; }
    denken(frage) {
      this.leeren(); this.s.versetzen(this.feld.x + this.feld.b / 2, this.feld.y + this.feld.h / 2); this.art = 'denken'; const form = frage && window.Formen && window.Formen.raten(frage), da = form && window.Formen.lager.has(form) && this.ahnung(form); if (form && !da) window.Formen.laden(form).then((f) => { if (f && this.art === 'denken' && this.gedacht === frage) { const t = this.s; this.schriftBehalten(() => this.ahnung(form)); t.dirty = true; } }); this.gedacht = frage; const P = [], c = [this.ton(0), this.ton(1), this.ton(2)]; this.art = 'denken';
      // Wirbel: zwei Spiralarme um einen glühenden Kern, dazu ein dünner Strahl nach oben und unten
      const NW = this.s.N > 60000 ? 26000 : 14000; for (let i = 0; !da && i < NW; i++) { const q = Math.random(), arm = i % 3, rr = Math.pow(q, .62), R = 12 + rr * Math.min(190, this.feld.b * .5), w = arm * 2.094 + rr * 5.2 + (Math.random() - .5) * (.35 + .9 * (1 - rr)), d = (Math.random() - .5) * (26 * Math.exp(-rr * 5) + 5), kern = Math.exp(-rr * 5.5); if (i % 46 === 0) { const h = (Math.random() - .5), s2 = Math.abs(h) * 12; P.push((Math.random() - .5) * s2, h * 330, (Math.random() - .5) * s2, 0, 0, 0, ...c[0], .5 * (1 - Math.abs(h) * 1.8), 1.5); continue; } P.push(R * Math.cos(w), d, R * Math.sin(w), 0, 0, 0, ...c[arm === 2 ? 0 : arm].map((v) => v + (1 - v) * kern), .28 + .6 * kern + .2 * Math.random(), 1.1 + 1.1 * Math.random()); }
      if (!da) this.s.kipp = -.62; const uhr = { t: 0 }; if (!da) this.s.vorBild = (dt) => { uhr.t += dt; this.s.yaw -= dt * (1.1 + Math.min(2.2, uhr.t * .12)); this.s.kipp = -.62 + .2 * Math.sin(uhr.t * .5); this.s.zoom = 1 + .05 * Math.sin(uhr.t * 2.2); }; if (!da) this.s.teil(P, { id: 1, spin: 1, dauer: .8 }); if (!frage) return;
      const f = this.feld, Q = [], kurz = frage.length > 90 ? frage.slice(0, 88).replace(/\s+\S*$/, '') + ' …' : frage; let px = 27, zl; do { zl = this.umbrechen(kurz, px, 800, f.b); px -= 1; } while (zl.length > 3 && px > 17); px += 1;
      zl.slice(0, 4).forEach((t, i) => this.text(Q, t, -f.b / 2, -f.h / 2 + i * px * 1.16, { px, gew: 800, farbe: rgb(this.w.leise) })); this.s.teil(Q, { id: 9998, zug: .15, dauer: .35 });
    }
    // Das Foto löst sich in Punkte auf, bekommt Tiefe und atmet, bis die Antwort aus ihm herausfließt.
    async fotoWolke(daten, frage) {
      const b = new Image(); b.src = daten; try { await b.decode(); } catch (e) { this.denken(frage); return; }
      this.denken(''); this.s.allesLoesen(); this.art = 'denken'; const f = this.feld, m = Math.min(f.b * .94 / b.width, (f.h - 60) / b.height), B = b.width * m, H = b.height * m, n = this.s.N > 60000 ? 34000 : 20000, r = Math.sqrt(B * H / n), w = Math.max(8, Math.round(B / r)), h = Math.max(8, Math.round(H / r)), k = document.createElement('canvas'); k.width = w; k.height = h; const g = k.getContext('2d', { willReadFrequently: true }); g.drawImage(b, 0, 0, w, h); const D = g.getImageData(0, 0, w, h).data;
      // Tiefe geschätzt: Kanten und Farben, die sich vom Bildrand abheben, liegen vorn
      const rand = [0, 0, 0]; let rn = 0; for (let x = 0; x < w; x++) for (const y of [0, h - 1]) { const q = (y * w + x) * 4; for (let j = 0; j < 3; j++) rand[j] += D[q + j]; rn++; } for (let y = 0; y < h; y++) for (const x of [0, w - 1]) { const q = (y * w + x) * 4; for (let j = 0; j < 3; j++) rand[j] += D[q + j]; rn++; } for (let j = 0; j < 3; j++) rand[j] /= rn;
      let T = new Float32Array(w * h); for (let i = 0; i < w * h; i++) { const x = i % w / w - .5, y = Math.floor(i / w) / h - .5, d = Math.hypot(D[i * 4] - rand[0], D[i * 4 + 1] - rand[1], D[i * 4 + 2] - rand[2]) / 220; T[i] = Math.min(1, d) * Math.exp(-(x * x + y * y) * 3.2) + .35 * Math.exp(-(x * x + y * y) * 6) + y * .18; }
      let mittel = 0; for (let i = 0; i < w * h; i++) mittel += (D[i * 4] + D[i * 4 + 1] + D[i * 4 + 2]) / 765 / (w * h); const hell = Math.max(.5, Math.min(1, Math.log(.46) / Math.log(Math.max(.05, Math.min(.9, mittel)))));   // dunkle Fotos etwas anheben
      const weich = (A, s) => { const Q = new Float32Array(w * h); for (let y = 0; y < h; y++) { let a = 0, c = 0; for (let x = -s; x < w; x++) { if (x + s < w) { a += A[y * w + x + s]; c++; } if (x - s - 1 >= 0) { a -= A[y * w + x - s - 1]; c--; } if (x >= 0) Q[y * w + x] = a / c; } } const R = new Float32Array(w * h); for (let x = 0; x < w; x++) { let a = 0, c = 0; for (let y = -s; y < h; y++) { if (y + s < h) { a += Q[(y + s) * w + x]; c++; } if (y - s - 1 >= 0) { a -= Q[(y - s - 1) * w + x]; c--; } if (y >= 0) R[y * w + x] = a / c; } } return R; };
      const s0 = Math.max(2, Math.round(w / 34)); T = weich(weich(T, s0), s0); const P = []; for (let i = 0; i < w * h; i++) { const x = i % w, y = Math.floor(i / w); P.push((x + .5 - w / 2) * r, (y + .5 - h / 2) * r + 22, (T[i] - .45) * 150, 0, 0, 0, ...[0, 1, 2].map((j) => Math.pow(D[i * 4 + j] / 255, hell)), 1, r * 1.5); }
      const s = this.s; s.kipp = 0; s.yaw = 0; let t = 0; s.vorBild = (dt) => { t += dt; s.yaw = Math.sin(t * .9) * .42 * Math.min(1, t / 2); s.kipp = Math.sin(t * .6) * .12; s.streu = Math.min(1, Math.max(0, t - 2.2) / 5) * (.65 + .35 * Math.sin(t * 1.7)); }; s.teil(P, { id: 1, spin: 1, zug: .7, dauer: .9, reihe: (p, j) => (p[j + 1] + H / 2) / H });
      const Q = [], px = 22; this.umbrechen(frage, px, 800, f.b).slice(0, 2).forEach((z, i) => this.text(Q, z, -f.b / 2, -f.h / 2 + i * 26, { px, gew: 800, farbe: rgb(this.w.leise) })); s.teil(Q, { id: 9998, zug: .15, dauer: .35 }); this.gedacht = null;
    }
    schriftBehalten(f) { const s = this.s, M = s.d[6], weg = []; for (let i = 0; i < s.N; i++) if (M[i * 3 + 1] > 0 && M[i * 3 + 1] < 9000) { s.alsStaub(i, 0, .9); weg.push(i); } s.mischen(weg); s.frei.push(...weg); s.naechste = Math.max(2, s.naechste); f(); }
    zeile(z) { for (const k of ['kopf', 'punkt', 'balken', 'knoten', 'kante', 'koerper', 'strom', 'marke', 'strecke', 'vieleck', 'winkel', 'formel', 'kurve', 'stelle', 'pol', 'kreis', 'ecke', 'bauteil', 'kugel', 'mal', 'vorlage']) if (z[k]) this[k](z[k]); if (z.zeile) this.reihe(z.zeile); }

    mal(f) { f(this); }
    kopf(k) {
      const f = this.feld, M = this.s.d[6], wolke = this.art === 'denken' && k.ki && k.art === 'modell' && !matchMedia('(prefers-reduced-motion: reduce)').matches ? Array.from({ length: this.s.N }, (_, i) => i).filter((i) => M[i * 3 + 1] === 1) : null, gier = this.s.yaw, kipp = this.s.kipp; this.leeren(wolke && wolke.length > 400 ? wolke : undefined); this.art = k.art; this.k = k; this.reglerAnfang(k); this.i = 0; this.alt = null; this.kn = {}; this.leer = []; this.labels = [];
      this.s.versetzen(f.x + f.b / 2, f.y + f.h / 2); this.s.saum = f.y + f.h;   // darunter steht Text: dort blendet das Bild aus
      const b = f.b / 2, P = [], klein = k.art === 'reise'; let px = klein ? 18 : 29, zl; do { zl = this.titelZeilen(k.titel, px, f.b); px -= 1; } while (zl.length > 2 && px > 19); px += 1;
      let y = -f.h / 2; for (const t of zl) { this.text(P, t, -b, y, klein ? { px, farbe: rgb(this.w.leise), max: f.b } : { px, gew: 800 }); y += px * 1.16; }
      if (k.unter) { y += 3; this.text(P, k.unter, -b, y, { px: 16, farbe: rgb(this.w.leise), max: f.b }); y += 22; }
      this.s.teil(P, { id: 9999, zug: .5, dauer: .9, reihe: (p, q) => (p[q] + b) / f.b });
      const yA = y + 12; this.o = y + 18 + (k.anzeigen && k.anzeigen.length ? 62 : 0); this.u = f.h / 2; this.l = -b; this.r = b;
      if (k.art === 'balken' && k.ki) this.balkenAnfang();
      if (k.art === 'linie') this.achsen();
      if (k.art === 'tabelle') this.spalten();
      if (k.art === 'mathe') this.matheAnfang();
      if (k.art === 'kugeln') this.kugelnAnfang();
      if (k.art === 'menge' && k.ki) this.mengeAnfang(); if (k.art === 'reise') this.reiseAnfang();
      if (k.art === 'funktion') this.funktionAnfang();
      if (k.art === 'modell') { this.s.kipp = k.kipp || 0; this.s.wiegen = k.wiegen == null ? .5 : k.wiegen; this.s.pulsAn = !!k.puls; this.s.yaw = k.yaw || 0; const my = (this.o + this.u) / 2; this.s.mitte = [this.s.mitte[0], this.s.mitte[1] + my]; this.verschoben = my; this.verschieben(-my); this.mass = Math.min(f.b / 2 / (k.breit || 1), (this.u - this.o) / 2 / (k.hoch || 1)); if (k.ki) this.festAnfang(); if (this.s.gehalten) this.schweben(gier, kipp); }
      const pf = k.pulsF && this.rechne(k.pulsF); if (pf) { const f = () => { this.s.pulsHz = Math.max(.1, Math.min(4, pf() / 60)); }; this.lebend.push(f); f(); }
      if (k.anzeigen && k.anzeigen.length) this.anzeigenBauen(k.anzeigen, yA - (k.art === 'modell' ? this.verschoben : 0));
    }
    // Überschrift an die neue Mitte anpassen, wenn das Modell mittig sitzt
    verschieben(dy) { const [A, B, , , , , M] = this.s.d; for (let i = 0; i < this.s.N; i++) { A[i*3+1] += dy; if (B[i*4+3] < .5) B[i*4+1] += dy; } this.s.dirty = true; }

    // ---------- Graph ----------
    achsen() {
      const k = this.k, P = [], le = rgb(this.w.leise); this.gu = this.u - 24; this.go = this.o + 26;
      this.X = (v) => this.l + 4 + (v - k.x[0]) / (k.x[1] - k.x[0]) * (this.r - this.l - 10); this.Y = (v) => this.gu - (v - k.y[0]) / (k.y[1] - k.y[0]) * (this.gu - this.go);
      for (const v of k.stufen || []) { const y = this.Y(v); this.punktlinie(P, this.l, y, this.r, y, le, v === k.y[0] ? .9 : .5, v === k.y[0] ? 2.5 : 6); }
      this.stufenOffen = (k.stufen || []).filter((v) => v !== k.y[0]);
      { const M = k.marken || [], T = M.map((v, i) => (k.namen && k.namen.length === M.length && k.namen[i]) || String(v).replace('.', ',') + (k.marke ? '\u00a0' + k.marke : '')), eng = M.length > 1 ? Math.min(...M.slice(1).map((v, i) => Math.abs(this.X(v) - this.X(M[i])))) : 1e9; let px = 15; const breit = () => Math.max(0, ...T.map((t) => this.breite(t, px, 400))); while (px > 11.5 && breit() + 5 > eng) px -= .5; let kurz = breit() + 3 > eng; if (kurz && k.namen) { T.forEach((t, i) => { T[i] = t[0]; }); px = 13; kurz = breit() + 3 > eng; } const schritt = kurz ? Math.ceil((breit() + 6) / eng) : 1;   // passt nicht alles, dann gleichmäßig weniger, nie nur die ersten
      M.forEach((v, i) => { if (i % schritt) return; const h = this.breite(T[i], px, 400) / 2; this.text(P, T[i], Math.max(this.l - 8 + h, Math.min(this.r + 8 - h, this.X(v))), this.gu + 6, { px, farbe: le, aus: 'mitte' }); }); }
      this.s.teil(P, { zug: .5, reihe: (p, q) => (p[q] - this.l) / (this.r - this.l) });
    }
    // Achsenzahlen erst, wenn die Linie steht: Jede sucht sich die Stelle, an der sie der Linie nicht in die Quere kommt
    stufenSchreiben() {
      const S = this.stufenOffen, L = this.spur; if (!S || !S.length || !L) return; this.stufenOffen = null; const k = this.k, le = rgb(this.w.leise), P = [], hoehe = (x) => { for (let i = 1; i < L.length; i++) if (x <= L[i][0]) { const [a, b] = L[i - 1], [c, d] = L[i]; return b + (d - b) * Math.max(0, Math.min(1, (x - a) / (c - a || 1))); } return L[L.length - 1][1]; };
      const komma = Math.min(3, Math.max(...S.map((v) => (String(v).split('.')[1] || '').length)));
      for (const v of S) { const y = this.Y(v), t = v.toLocaleString('de-DE', { minimumFractionDigits: komma, maximumFractionDigits: komma }) + (k.kurz ? ' ' + k.kurz : ''), b = this.breite(t, 15, 400); const platz = (x, o) => Math.min(...[0, .5, 1].map((q) => hoehe(x + b * q)).map((h) => (h < o - 3 ? o - 3 - h : h - o - 21)));
        // alle am linken Rand, über der Hilfslinie, notfalls darunter; nur wenn beides die Linie trifft, rückt die Zahl nach rechts
        let ort = null; for (let i = 0; i <= 12 && !ort; i++) for (const o of [y - 21, y + 3]) { const x = this.l + 9 + (this.r - this.l - b - 12) * i / 12; if (!ort && o + 20 < this.gu && platz(x, o) > 3) ort = [x, o]; }
        ort = ort || [this.l + 9, y - 21]; this.text(P, t, ...ort, { px: 15, farbe: ort[1] > hoehe(ort[0]) ? this.farbeOder(null) : le }); }
      this.s.teil(P, { zug: .2, dauer: .5 });
    }
    punkt(p) {
      const x = this.X(p.x), y = this.Y(p.y), c = this.ton(0), c2 = this.ton(1), a = this.alt, P = [], id = this.s.naechste++;
      if (a) {
        const L = Math.hypot(x - a.x, y - a.y), n = Math.round(L * 4.2);
        for (let i = 0; i < n; i++) { const t = i / n, q = (Math.random() - .5); P.push(a.x + (x - a.x) * t, a.y + (y - a.y) * t + q * 4.4, 0, 0, 0, 0, ...c, 1, 1.9); }
        this.fuellen(P, a.x, Math.min(a.y, y), x, this.gu, c, (px, py) => { const oben = a.y + (y - a.y) * (px - a.x) / (x - a.x); return py < oben + 3 ? 0 : .08 + .62 * Math.pow(1 - (py - oben) / (this.gu - this.go), 2.2); });
      }
      for (let i = 0; i < 190; i++) { const w = i * 2.4, r = Math.sqrt(i / 190) * (p.ende ? 7.5 : 5); P.push(x + Math.cos(w) * r, y + Math.sin(w) * r, 4, 0, 0, 0, ...c2, 1, 1.7); }
      const spur = this.spur = a ? [...(this.spur || []), [x, y]] : [[x, y]];
      if (p.ende) {   // die Zahl steht über der Linie, nie auf ihr: höchster Punkt der Linie im Bereich des Textes
        const li = this.r - this.breite(p.anzeige, 26, 800) - 8; let oben = y; for (let i = 1; i < spur.length; i++) { const [xa, ya] = spur[i - 1], [xb, yb] = spur[i]; if (xb < li) continue; oben = Math.min(oben, yb, xa < li ? ya + (yb - ya) * (li - xa) / (xb - xa) : ya); }
        this.text(P, p.anzeige, this.r, Math.max(this.go - 44, oben - 42), { px: 26, gew: 800, farbe: c2, aus: 'rechts' }); this.stufenSchreiben();
      }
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
      const k = this.k, n = k.anzahl, platz = (this.u - this.o) / n, h = Math.min(platz, n < 3 ? 150 : 104), i = this.i++, y = this.o + i * h + Math.max(0, (platz - h) * .3), P = [], T = [], id = this.s.naechste++, c = this.ton(b.ton == null ? 0 : b.ton), W0 = this.r - this.l, eng = h < 42, li = this.l + (eng ? W0 * .33 : 0), L = eng ? W0 * .42 : W0;   // kleine Handys: Name, Stab und Zahl in einer Zeile
      const lebF = this.rechne(b.f); if (lebF) b = { ...b, wert: Math.max(1e-9, Math.min(k.max, this.groesster(lebF))) }; const zahlJetzt = () => window.zahlSchreiben(lebF(), b.stellen || 0) + (b.einheit ? '\u00a0' + b.einheit : ''); const lebt = lebF ? zahlJetzt : null; if (lebF) b.anzeige = window.zahlSchreiben(b.wert, b.stellen || 0) + (b.einheit ? ' ' + b.einheit : '');
      const br = Math.max(5, L * b.wert / k.max), dick = eng ? Math.max(4, Math.min(8, h * .26)) : Math.max(5, Math.min(21, (h - 27) * .36)), R = Math.min(dick, br / 2), zpx = h > 70 ? 21 : eng ? 16 : 18, zb = this.breite(b.anzeige, zpx, 800), aussen = !lebF && !eng && br + 12 + zb < L, cy = eng ? y + 9 : y + 25 + dick, r = R < 8 ? Math.max(1.6, R / 2.2) : Math.max(3.1, R / 5.4);   // Die Länge stimmt immer: Kleines wird zur winzigen Perle, nie zum dicken Ball
      this.text(T, b.name, this.l, y - 2, { px: eng ? 16 : 17, max: eng ? W0 * .33 - 8 : aussen ? L : L - zb - 14 }); if (lebF) this.zifferBauen(zahlJetzt, this.r, y - 3, { px: zpx, gew: 800, aus: 'rechts', id }); else this.text(T, b.anzeige, aussen ? this.l + br + 11 : this.r, aussen ? cy - zpx * .62 : y - 3, { px: zpx, gew: 800, aus: aussen ? undefined : 'rechts' });
      for (let x = r * .5, q = 0; x < br; x += r * .866, q++) {   // Stab mit runden Enden: Ringe aus Perlen, nur die sichtbare Vorderseite
        const e = x < R ? R - x : x > br - R ? x - br + R : 0, ra = Math.sqrt(Math.max(0, R * R - e * e)), m = Math.max(1, Math.round(Math.PI * ra / r)); for (let j = 0; j < m; j++) { const w = (j + .5 + (q & 1 ? .25 : -.25)) / m * Math.PI, ny = -Math.cos(w) * ra / R, nz = Math.sin(w) * ra / R, nx = (x < R ? -e : x > br - R ? e : 0) / R, f = .95 + Math.random() * .1; P.push(li + x, cy + ny * R, nz * R, nx, ny, nz, c[0] * f, c[1] * f, c[2] * f, 1, r * 1.16); }
      }
      this.s.teil(T, { id, zug: .3, dauer: .7 }); const stab = this.s.teil(P, { id, spin: 1, zug: .8, dauer: .8, reihe: (q, j) => (q[j] - li) / L }); if (lebF) this.balkenBeleben(stab.liste, lebF, br, li, L);
      this.treffer.push({ id, name: b.name, get wert() { return lebt ? lebt() : b.gross || b.anzeige; }, info: b.info, d: (X, Y) => (Y > y - 6 && Y < y + h - 6 ? 0 : 999) });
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
