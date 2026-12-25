/* Fertige Formen: echte Modelle als Punktwolken (formen/*.bin, Katalog in formen.js).
   Formen.raten erkennt sie schon in der Frage, dann baut der Schwarm beim Warten ihre Wolke. */
(() => {
  'use strict';
  const K = window.FORMEN || {}, Z = window.Zeichner.prototype, lager = new Map(), laeuft = new Map();
  const ORT = window.FORMEN_ORT || ''; if (!ORT) for (const id in K) if (K[id].f) delete K[id];   // ohne Server gibt es nur die Formen, die in der App liegen
  function lesen(b, t) {
    const n = Math.floor(b.byteLength / (t ? 13 : 12)), v = new DataView(b), P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3), S = new Float32Array(n);
    for (let i = 0, q = 0; i < n; i++, q += 12) {
      for (let j = 0; j < 3; j++) { P[i * 3 + j] = v.getUint16(q + j * 2, true) / 32767.5 - 1; C[i * 3 + j] = v.getUint8(q + 8 + j) / 255; }
      let x = v.getUint8(q + 6) / 127.5 - 1, y = v.getUint8(q + 7) / 127.5 - 1; const z = 1 - Math.abs(x) - Math.abs(y); if (z < 0) { const a = x; x = (1 - Math.abs(y)) * (a < 0 ? -1 : 1); y = (1 - Math.abs(a)) * (y < 0 ? -1 : 1); }
      const s = v.getUint8(q + 11), l = (Math.hypot(x, y, z) || 1) / (s > 127 ? .9 : 1); N[i * 3] = x / l; N[i * 3 + 1] = y / l; N[i * 3 + 2] = z / l; S[i] = 1.002 + Math.min(.996, (s & 127) / 127 * .996);
    }
    // mittlerer Abstand zum nächsten Nachbarn: bestimmt, wie groß ein Strich sein muss, damit die Haut geschlossen ist
    const A = []; for (let k = 0; k < 80; k++) { const i = Math.floor(k / 80 * n) * 3; let d = 9; for (let j = 0; j < n * 3; j += 3) { const e = (P[i] - P[j]) ** 2 + (P[i + 1] - P[j + 1]) ** 2 + (P[i + 2] - P[j + 2]) ** 2; if (e < d && j !== i) d = e; } A.push(Math.sqrt(d)); }
    return { n, P, N, C, S, T: t ? new Uint8Array(b, n * 12, n) : null, ab: A.sort((a, b2) => a - b2)[40] };
  }
  async function laden(id) {
    if (lager.has(id)) return lager.get(id); if (!K[id]) return null; if (laeuft.has(id)) return laeuft.get(id); if (K[id].eigen) { const f = window.Formen.bauen(id); lager.set(id, f); return f; }
    const p = (async () => {
      try {
        const fern = !!K[id].f, url = (fern ? ORT : '') + 'formen/' + id + '.bin' + (fern ? '?v=' + K[id].f : ''); let r = null, kiste = null;
        if (fern && window.caches) try { kiste = await caches.open('formen1'); r = await kiste.match(url); } catch (e) { kiste = null; }
        if (!r) { const ab = new AbortController(), uhr = setTimeout(() => ab.abort(), 9000); r = await fetch(url, { signal: ab.signal }); clearTimeout(uhr); if (!r.ok) return null; if (kiste) kiste.put(url, r.clone()).catch(() => {}); }
        const f = lesen(await r.arrayBuffer(), K[id].t), e = K[id].e; if (e) for (let i = 0; i < f.n; i++) { const j = i * 3; if (Math.hypot(f.P[j] - e[0][0], f.P[j + 1] - e[0][1], f.P[j + 2] - e[0][2]) < e[1]) { f.S[i] = .9; if (e[2]) for (let k = 0; k < 3; k++) f.C[j + k] = f.C[j + k] * .15 + e[2][k] / 300; f.hell = (f.hell || 0) + 1; } } lager.set(id, f); if (lager.size > 15) lager.delete(lager.keys().next().value); return f;
      } catch (e) { return null; } finally { laeuft.delete(id); }
    })(); laeuft.set(id, p); return p;
  }
  const woerter = (t) => t.toLowerCase().replace(/[„“"'?!.,;:()]/g, ' ').split(/\s+/).filter(Boolean);
  // Trefferliste zu einer Frage: ganze Wörter zählen mehr als Anfänge zusammengesetzter Wörter (Löwenmähne)
  function passend(text, max = 8) {
    const W = woerter(text), r = []; for (const id in K) { let s = 0; for (const w of K[id].w) for (const v of W) { if (v === w) s = Math.max(s, 10 + w.length); else if (w.length > 4 && v.startsWith(w)) s = Math.max(s, 3 + w.length); else if (w.length > 4 && v.endsWith(w)) s = Math.max(s, 2 + w.length); } if (s) r.push([id === 'mensch' ? s - 9 : s, id]); }   // „Mensch“ steht oft nur nebenbei in der Frage
    return r.sort((a, b) => b[0] - a[0]).slice(0, max).map((e) => e[1]);
  }
  window.Formen = { K, laden, passend, raten: (t) => passend(t, 1)[0] || null, lager };

  // Orte auf der Erdkugel: Länge und Breite in Grad, y zeigt nach unten. Nur auf Wunsch beschriftet.
  if (K.erde) { const O = { Deutschland: [10.3, 51], Europa: [15, 50], Afrika: [20, 5], Asien: [95, 45], Nordamerika: [-100, 45], 'Südamerika': [-60, -12], Australien: [134, -25], Antarktis: [0, -82], Atlantik: [-32, 25], Pazifik: [-150, 0], 'Indischer Ozean': [78, -18], Nordpol: [0, 89], 'Südpol': [0, -89], 'Äquator': [20, 0], Nordhalbkugel: [35, 42], 'Südhalbkugel': [22, -28], 'Österreich': [14.5, 47.5], Schweiz: [8.2, 46.8], 'Türkei': [35, 39], Ukraine: [31, 49], China: [104, 35], Indien: [79, 22], Japan: [138, 37], USA: [-98, 39], Brasilien: [-52, -10], Russland: [90, 60], 'Großbritannien': [-2, 53], Spanien: [-4, 40], Italien: [12.5, 43] };
    K.erde.p = Object.fromEntries(Object.entries(O).map(([n, [l, b]]) => { const a = l * Math.PI / 180, c = b * Math.PI / 180; return [n, [Math.sin(a) * Math.cos(c), -Math.sin(c), Math.cos(a) * Math.cos(c)]]; })); K.erde.still = 1; }

  /* k: id, pos, gross, dreh, name, info, stellen [{an, info, label}], nur [Teile], betont [Teile] */
  // Beschriftete Orte einer Kugel sollen vorn liegen
  Z.ortVorn = function (k, q) {
    if (!q.still || !(k.stellen && k.stellen.length)) return 0; let x = 0, z = 0; for (const e of k.stellen) if (q.p[e.an]) { x += q.p[e.an][0]; z += q.p[e.an][2]; } if (Math.hypot(x, z) < .15) return 0; const yaw = this.kasten ? this.s.yaw : q.d; return -Math.atan2(x, z) - yaw * .75 + (k.licht && Math.abs(k.licht[0]) > .5 ? Math.sign(k.licht[0]) * .62 : 0);   // von der Seite beleuchtet: Der Ort liegt am Tag, nicht im Dunkeln
  };
  Z.vorlage = function (k) {
    const f = lager.get(k.id), q = K[k.id]; if (!f) return; if (k.licht && !this.gerade && this.kasten) { this.gerade = true; this.s.yaw = 0; this.s.matrix(); } const s = this.s, M = this.mass, m = M * (k.gross || 1), pos = (k.pos || [0, 0, 0]).map((v) => v * M), w = k.dreh || this.ortVorn(k, q) || 0, cw = Math.cos(w), sw = Math.sin(w);
    if (!this.kasten) { s.yaw = q.d; s.kipp = q.k; s.matrix(); }   // jede Form kennt ihre beste Ansicht
    const teile = q.t, zeig = (t) => !teile || !k.nur || k.nur.includes(teile[t]), matt = (t) => teile && k.betont && !k.betont.includes(teile[t]), n = Math.max(400, Math.min(f.n, Math.round(Math.min(s.frei.length * .62, f.n * (k.gross < .3 ? Math.min(.74, .03 + 7 * k.gross * k.gross) : Math.min(1, .18 + (k.gross || 1) * .82))))));
    const blass = teile ? teile.map((_, t) => !!matt(t)) : [false]; const g = Math.max(1.5, f.ab * Math.sqrt(f.n / n) * m * 1.75), G = new Map(), K6 = [1e9, -1e9, 1e9, -1e9, 1e9, -1e9], gr = s.grund, t0 = s.naechste;
    if (!this.proben) this.proben = []; const nc = Math.cos(k.neig || 0), ns = Math.sin(k.neig || 0), hin = (x, y, z) => { const a = x * cw + z * sw; return [pos[0] + (a * nc - y * ns) * m, pos[1] + (a * ns + y * nc) * m, pos[2] + (z * cw - x * sw) * m]; };   // neig kippt in der Bildebene, oben nach rechts
    for (let i = 0; i < n; i++) {
      const t = f.T ? f.T[i] : 0; if (!zeig(t)) continue; let e = G.get(t); if (!e) G.set(t, e = { P: [], flaeche: [] }); const j = i * 3, fx = f.P[j], fz = f.P[j + 2], ax = fx * cw + fz * sw, x = pos[0] + (ax * nc - f.P[j + 1] * ns) * m, y = pos[1] + (ax * ns + f.P[j + 1] * nc) * m, z = pos[2] + (fz * cw - fx * sw) * m, nx = f.N[j], nz = f.N[j + 2]; let c0 = f.C[j], c1 = f.C[j + 1], c2 = f.C[j + 2];
      if (blass[t]) { let c = [c0, c1, c2]; const h = c[0] * .3 + c[1] * .6 + c[2] * .1; c = c.map((v, a) => (s.hell ? (h * .55 + v * .1) * .55 + gr[a] * .45 : (h * .34 + v * .16 + .17) * .78  + gr[a] * .3)); [c0, c1, c2] = c; }   // blass, aber nie schwarz
      const na = nx * cw + nz * sw; e.P.push(x, y, z, na * nc - f.N[j + 1] * ns, na * ns + f.N[j + 1] * nc, nz * cw - nx * sw, c0, c1, c2, f.S[i] < 1 ? .9 : w || q.perle || k.gross < .3 ? 1 : f.S[i], g); if (i % 40 === 0) this.proben.push([x, y, z]); if (e.P.length % 1100 < 11) e.flaeche.push([x, y, z]);
      if (x < K6[0]) K6[0] = x; if (x > K6[1]) K6[1] = x; if (y < K6[2]) K6[2] = y; if (y > K6[3]) K6[3] = y; if (z < K6[4]) K6[4] = z; if (z > K6[5]) K6[5] = z;
    }
    const B = this.kasten = this.kasten || [1e9, -1e9, 1e9, -1e9, 1e9, -1e9]; K6.forEach((v, i) => { B[i] = i & 1 ? Math.max(B[i], v) : Math.min(B[i], v); }); const [x0, x1, y0, y1, z0, z1] = K6; this.unten = Math.max(this.unten, y1);
    this.groesse = [Math.max(this.groesse[0], -x0, x1), Math.max(this.groesse[1], -y0, y1), Math.max(this.groesse[2], -z0, z1)]; s.weit = Math.max(s.weit, 1.15 * Math.hypot(Math.max(-x0, x1), Math.max(-y0, y1), Math.max(-z0, z1)));
    if (!this.urZiel && t0 < 3) { s.ur = [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2]; }
    const erste = s.naechste, ids = {}, listen = [], info = (name) => ((k.stellen || []).find((e) => e.an === name) || {}).info; let nr = 0;
    if (k.licht) for (const e of G.values()) this.beleuchten(e.P, k.licht);
    for (const [t, e] of [...G].sort((a, b) => b[1].P.length - a[1].P.length)) {
      const id = s.naechste++, name = teile ? teile[t] : k.name || q.n; ids[name] = id; listen.push(s.teil(e.P, { id, spin: 1, fliessen: true, zug: .55, dauer: 1.25, reihe: (p, j) => Math.min(1, nr * .06) + .6 * (y1 - p[j + 1]) / (y1 - y0 || 1) }).liste); nr++;
      this.treffer.push({ id, name, wert: name, info: teile ? info(name) : k.info, flaeche: e.flaeche, d: (X, Y) => { const x = X + s.mitte[0], y = Y + s.mitte[1]; let best = 1e9; for (const p of e.flaeche) { const r = s.schirm(...p), d = Math.hypot(x - r[0], y - r[1]); best = Math.min(best, d < 20 ? -300 - r[2] + d * .5 : d); } return best; } });
    }
    if (k.id === 'erde' && k.neig) { const A = [], L = 1.42; for (let i = 0; i < 420; i++) { const t = (i / 419 * 2 - 1) * L; if (Math.abs(t) < 1.01) continue; const p = hin(0, t, 0); for (let j = 0; j < 3; j++) A.push(p[0] + (Math.random() - .5) * 2, p[1] + (Math.random() - .5) * 2, p[2] + (Math.random() - .5) * 2, 0, 0, 0, 1.5, .62, .5, 1, 2.4); } this.achseId = s.naechste++; s.teil(A, { id: this.achseId, spin: 1, zug: .5, dauer: 1 }); this.treffer.push({ id: this.achseId, name: 'Erdachse', wert: 'Erdachse', info: 'Sie ist um 23,4 Grad geneigt und zeigt das ganze Jahr in dieselbe Richtung.', anker: hin(0, -1.3, 0), d: (X, Y) => { const e = s.schirm(...hin(0, -1.25, 0)), d = Math.hypot(X + s.mitte[0] - e[0], Y + s.mitte[1] - e[1]); return d < 22 ? -650 + d * 4 : 999; } }); }   // gekippte Erde: ohne sichtbare Achse erklärt das Bild nichts
    const stellen = (k.stellen && k.stellen.length ? k.stellen : k.beschriften === false || q.still || (k.gross || 1) < .6 ? [] : Object.keys(q.p).slice(0, 5).map((an) => ({ an }))).filter((e) => q.p[e.an] && (!teile || zeig(teile.indexOf(e.an))));
    const nurName = !(k.stellen && k.stellen.length) && k.beschriften !== false && !teile && k.pos && Math.hypot(...k.pos) > .12; const klein = !k.label && ((k.gross || 1) <= .12 || q.ding); if (nurName && klein) stellen.length = 0; else if (nurName) { stellen.length = 0; const oben = [pos[0], y0 + (y1 - y0) * .12, pos[2]]; const vorher = this.marken.length; if ((k.gross || 1) <= .3) oben[1] = (y0 + y1) / 2; this.festLabel(k.label || k.name || q.n, ids[k.name || q.n], oben, [-3, 3, -3, 3, -3, 3]); if ((k.gross || 1) <= .3 && this.marken.length > vorher) this.marken[this.marken.length - 1].unter = (y1 - y0) / 2; }   // mehrere Formen nebeneinander: der Name sagt mehr als fünf Körperteile
    if (stellen.some((e) => /^\d/.test(e.label || ''))) { const mit = stellen.filter((e) => /^\d/.test(e.label || '')); for (const e of stellen) if (mit.includes(e) || mit.length >= 4 || e.label) continue; else e.stumm = true; }   // Nummern führen: daneben keine Schilder ohne Nummer, die Stelle bleibt antippbar
    if (k.label && k.pos && (k.gross || 1) <= .3) for (const e of stellen) e.stumm = true;   // kleine Form mit eigenem Namen: ein Schild genügt, die Stelle bleibt antippbar
    for (const e of stellen.slice(0, 8)) {
      const p = hin(...q.p[e.an]), id = ids[e.an] || s.naechste++; if (!ids[e.an]) this.treffer.push({ id, name: e.an, wert: e.an, info: e.info, anker: p, d: (X, Y) => { const r = s.schirm(...p), d = Math.hypot(X + s.mitte[0] - r[0], Y + s.mitte[1] - r[1]); return d < 24 && r[2] > -10 ? -700 + d * 4 : 999; } });
      if (e.stumm) continue; this.festLabel(e.label || e.an, id, p, [-3, 3, -3, 3, -3, 3]); if (!teile && this.marken.length) { const l = this.marken[this.marken.length - 1], o = q.p[e.an], N = [0, 0, 0]; l.haut = !q.eigen && !q.offen; for (let i = 0; i < f.n; i += 2) { const j = i * 3, a = f.P[j] - o[0], b = f.P[j + 1] - o[1], c = f.P[j + 2] - o[2]; if (a * a + b * b + c * c < .012) { N[0] += f.N[j]; N[1] += f.N[j + 1]; N[2] += f.N[j + 2]; } } const L = Math.hypot(...N); if (L > 8) l.normale = [(N[0] * cw + N[2] * sw) / L, N[1] / L, (N[2] * cw - N[0] * sw) / L]; }   // sitzt auf der Oberfläche: verdeckt heißt unsichtbar
    }
    // Einen ausdrücklich genannten Namen zeigt jede kleine Form, auch wenn daneben Stellen beschriftet sind. Geneigte Erde ohne Namen: Nordpol zur Sonne heißt Sommer.
    if (!nurName && k.pos && (k.gross || 1) < .6) { const jz = k.id === 'erde' && k.neig && k.licht && Math.abs(k.licht[0]) > .5 ? (k.neig * k.licht[0] > 0 ? 'Sommer' : 'Winter') : '', wort = k.label || jz, vor = this.marken.length; if (wort) { this.festLabel(wort, erste, [pos[0], (y0 + y1) / 2, pos[2]], [-3, 3, -3, 3, -3, 3]); if (this.marken.length > vor) this.marken[this.marken.length - 1].unter = (y1 - y0) / 2 * (k.neig ? 1.35 : 1); } }
    const le = q.l, LB = window.Leben; if (le && LB && s.leben.length < LB.MAX && !k.kreist && !k.licht && !k.neig && !(k.lebt && this.R && this.R.length)) { let art = LB.ART[le[0]]; if (art === 9 && stellen.length) art = 13;   // mit Schildern nur hin und her, sonst rundherum
      const l = { von: erste, bis: s.naechste - 1, art, tempo: le[1] || 1, st: le[2] || 1, c: pos, m, cw, sw, gy: Math.max(.1, q.g[1]) }; s.leben.push(l); for (const e of this.marken || []) if (e.id >= l.von && e.id <= l.bis) { e.ruhe = e.anker.slice(); e.leben = l; } }
    if (k.kreist) this.kreisen(listen, k.kreist, k.pos || [0, 0, 0], [...Object.values(ids), ...this.treffer.filter((e) => e.anker).map((e) => e.id)]); else if (k.lebt && this.R && this.R.length) this.beleben(listen, k.lebt, y1, [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], [...Object.values(ids), ...this.treffer.filter((e) => e.anker).map((e) => e.id)]);
    if (q.e && f.hell) s.schein = [f.hell * n / f.n, (Math.min(1, q.e[1]) * m * 2 + 30) * 2.1];
    if (!this.formen) this.formen = []; this.formen.push(k.id);
  };

  // Die Wolke beim Warten: dieselbe Form, noch unscharf. Trifft die Antwort dieselbe Form, zieht sie sich zum echten Bild zusammen.
  Z.ahnung = function (id) {
    const f = lager.get(id), q = K[id]; if (!f) return false; const s = this.s, r = Math.min(this.feld.b * .4, this.feld.h * .36), n = Math.min(11000, f.n), P = [], licht = s.hell ? .8 : 1.15, [gx, gy, gz] = q.g, m = r / Math.max(gx, gy * .92, gz * .6);
    for (let i = 0; i < n; i++) { const j = i * 3, a = (Math.random() + Math.random() - 1) * .075; P.push((f.P[j] + f.N[j] * a) * m, (f.P[j + 1] + f.N[j + 1] * a) * m, (f.P[j + 2] + f.N[j + 2] * a) * m, 0, 0, 0, ...[0, 1, 2].map((c) => Math.min(1, f.C[j + c] * .75 * licht + this.ton(i % 3)[c] * .3)), .62, 1.7); }
    s.yaw = q.d; s.kipp = q.k; s.pulsAn = id === 'herz'; let u = 0; s.vorBild = (dt) => { u += dt; s.yaw += dt * .55; s.zoom = 1 + .035 * Math.sin(u * 2.4); }; s.teil(P, { spin: 1, fliessen: true, dauer: 1.2, zug: .25 }); return true;
  };
})();
