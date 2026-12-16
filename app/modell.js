/* Feste 3D-Körper für frei erfundene Modelle (Antworten von Claude): geschlossene, beleuchtete Flächen,
   echte Verdeckung und Beschriftungen am Rand mit Linie zum Teil. */
(() => {
  'use strict';
  const Z = window.Zeichner.prototype, GOLD = 2.399963, TAU = Math.PI * 2;
  const norm = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };
  const kreuz = (a, b) => [a[1]*b[2] - a[2]*b[1], a[2]*b[0] - a[0]*b[2], a[0]*b[1] - a[1]*b[0]];

  // Licht von einer Seite (Mondphasen, Tag und Nacht): Was der Lichtrichtung abgewandt ist, wird dunkel, aber nicht unsichtbar
  Z.beleuchten = function (P, licht) {
    const L = norm(licht), nacht = this.s.hell ? .3 : .13; for (let i = 0; i < P.length; i += 11) { const d = P[i + 3] * L[0] + P[i + 4] * L[1] + P[i + 5] * L[2], f = nacht + (1 - nacht) * Math.max(0, Math.min(1, .5 + d * 7)); for (let j = 6; j < 9; j++) P[i + j] *= f; if (f < .6) P[i + 9] = .98; }   // die Nachtseite glänzt nicht
    const s = this.s; if (!this.gerade) { this.gerade = true; s.yaw = 0; s.matrix(); }   // Licht von links soll auch von links kommen
  };

  // Platz aufteilen: Hohe Modelle bekommen Beschriftungen links und rechts, breite darüber und darunter
  Z.festAnfang = function () {
    const k = this.k, b = this.r, h = (this.u - this.o) / 2; this.s.fest = true; this.seitlich = k.hoch / k.breit > .95;
    this.mass = .9 * (this.seitlich ? Math.min((b - 66) / k.breit, h / k.hoch) : Math.min(b / k.breit, (h - 46) / k.hoch));
    this.halb = h; this.gerade = false; this.marken = []; this.proben = []; this.wege = []; this.groesse = [0, 0, 0]; this.unten = -1e9; this.kasten = null; this.hochPx = 0; this.urZiel = null; this.s.weit = 60; this.boden = false; this.zoomZiel = 0; this.s.vorBild = (dt) => this.festTakt(dt); this.rand = k.breit * this.mass * 1.04; this.auftritt();
  };

  Z.fest = function (k) {
    const m = this.mass, id = this.s.naechste++, w = k.dreh || 0, cw = Math.cos(w), sw = Math.sin(w), pos = (k.pos || [0, 0, 0]).map((v) => v * m), c = this.ton(k.ton), c2 = k.ton2 == null ? c : this.ton(k.ton2);
    const grenze = Math.max(350, this.s.frei.length * .2), P = [], flaeche = [];
    let weg = null; const strich = ['figur', 'rohr', 'kugel'].includes(k.form), dicht = strich ? 2.4 : 5.6; const gesamt = (A) => Math.round(Math.max(60, Math.min(grenze, A / dicht)) * (k.glas ? .13 : 1)); let A = 0, n, g;
    // Körper werden um die y-Achse gebaut und dann auf die gewünschte Achse gelegt
    const legen = k.achse === 'x' ? (v) => [v[1], v[0], v[2]] : k.achse === 'z' ? (v) => [v[0], v[2], v[1]] : (v) => v;
    const fein = k.form === 'kugel' && Math.max(...k.r) * m < 9;   // Augen und Knöpfe bleiben glatt
    const drehe = (v) => { const [x, y, z] = legen(v); return [x * cw - y * sw, x * sw + y * cw, z]; };
    const winkel = (N, D) => { const U = norm(kreuz(N, Math.abs(N[1]) > .9 ? [1, 0, 0] : [0, 1, 0])), V = kreuz(N, U); let a = Math.atan2(D[0] * V[0] + D[1] * V[1] + D[2] * V[2], D[0] * U[0] + D[1] * U[1] + D[2] * U[2]) / Math.PI + (Math.random() - .5) * .07; a -= Math.floor(a); return 1.002 + a * .996; };
    const setze = (x0, y0, z0, N0, farbe = c, D = null) => { const [x, y, z] = legen([x0, y0, z0]), N = legen(N0), f = 1 + (Math.random() - .5) * .07; P.push(pos[0] + x * cw - y * sw, pos[1] + x * sw + y * cw, pos[2] + z, N[0] * cw - N[1] * sw, N[0] * sw + N[1] * cw, N[2], farbe[0] * f, farbe[1] * f, farbe[2] * f, D && strich && !k.glas && !fein ? winkel(drehe(N0), drehe(D)) : 1, g); };
    const scheibe = (anz, y, a, d, ny) => { for (let i = 0; i < anz; i++) { const r = Math.sqrt((i + .5) / anz), t = i * GOLD; setze(Math.cos(t) * r * a, y, Math.sin(t) * r * d, [0, ny, 0], c, [-Math.sin(t), 0, Math.cos(t)]); } };
    if (k.form === 'kugel') {
      const [a, b, d] = k.r.map((v) => v * m); A = 4 * Math.PI * Math.pow((Math.pow(a * b, 1.6) + Math.pow(a * d, 1.6) + Math.pow(b * d, 1.6)) / 3, .625); n = gesamt(A); g = Math.max(1.7, 1.75 * Math.sqrt(A / n));
      for (let i = 0; i < n; i++) { const y = 1 - 2 * (i + .5) / n, r = Math.sqrt(1 - y * y), t = i * GOLD, x = Math.cos(t) * r, z = Math.sin(t) * r, q = k.baender ? .5 + .5 * Math.sin(y * k.baender + Math.sin(t * 2) * .2) : 0; setze(x * a, y * b, z * d, norm([x / a, y / b, z / d]), q ? c.map((v, j) => v + (c2[j] - v) * q) : c, [-z, 0, x]); }
    } else if (k.form === 'zylinder' || k.form === 'kegel') {
      const [a, b, d] = k.r.map((v) => v * m), spitz = k.form === 'kegel', o = spitz ? Math.min(.95, k.oben || 0) : 1, r = (a + d) / 2, mantel = spitz ? Math.PI * r * (1 + o) * Math.hypot(r * (1 - o), 2 * b) : 2 * Math.PI * r * 2 * b, deckel = Math.PI * a * d; A = mantel + deckel * (1 + o * o); n = gesamt(A); g = Math.max(1.7, 1.75 * Math.sqrt(A / n));
      const nm = Math.round(n * mantel / A); for (let i = 0; i < nm; i++) { const h = (i + .5) / nm, t = i * GOLD, e = spitz ? Math.sqrt(o * o + (1 - o * o) * h) : 1, y = spitz ? -b + 2 * b * (e - o) / (1 - o) : -b + 2 * b * h; setze(Math.cos(t) * a * e, y, Math.sin(t) * d * e, norm([Math.cos(t) / a * r, spitz ? -r * (1 - o) / (2 * b) : 0, Math.sin(t) / d * r]), c, b > r ? [0, 1, 0] : [-Math.sin(t), 0, Math.cos(t)]); }
      const nd = Math.round(n * deckel / A); scheibe(nd, b, a, d, 1); if (o > 0) scheibe(Math.round(nd * o * o), -b, a * o, d * o, -1);
    } else if (k.form === 'kasten') {
      const R = k.r.map((v) => v * m); A = 8 * (R[0] * R[1] + R[1] * R[2] + R[0] * R[2]); n = gesamt(A); const s = Math.sqrt(A / n); g = Math.max(1.7, 1.6 * s);
      for (const [u, v, q] of [[0, 1, 2], [2, 1, 0], [0, 2, 1]]) { const nu = Math.max(1, Math.round(2 * R[u] / s)), nv = Math.max(1, Math.round(2 * R[v] / s)); for (const vz of [-1, 1]) for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const p = [0, 0, 0], N = [0, 0, 0]; p[u] = R[u] * (2 * (i + .5) / nu - 1); p[v] = R[v] * (2 * (j + .5) / nv - 1); p[q] = R[q] * vz; N[q] = vz; const D = [0, 0, 0]; D[R[u] >= R[v] ? u : v] = 1; setze(...p, N, c, strich ? D : null); } }
    } else if (k.form === 'rohr') {
      const q = this.pfad(k.pfad.map((v) => v.map((x) => x * m)), 48), R = Math.max(1.1, k.r * m), L = [0]; weg = q[24]; for (let i = 1; i < q.length; i++) L.push(L[i - 1] + Math.hypot(...q[i].map((v, j) => v - q[i - 1][j])));
      pos.fill(0); const ges = L[L.length - 1] || 1; A = TAU * R * ges; n = gesamt(A); g = Math.max(1.7, 1.75 * Math.sqrt(A / n)); let j = 0;
      for (let i = 0; i < n; i++) { const l = (i + .5) / n * ges; while (j < q.length - 2 && L[j + 1] < l) j++; const f = (l - L[j]) / (L[j + 1] - L[j] || 1), T = norm(q[j + 1].map((v, e) => v - q[j][e])), U = norm(kreuz(T, Math.abs(T[2]) > .9 ? [1, 0, 0] : [0, 0, 1])), V = kreuz(T, U), t = i * GOLD, N = U.map((v, e) => v * Math.cos(t) + V[e] * Math.sin(t)); setze(...q[j].map((v, e) => v + (q[j + 1][e] - v) * f + N[e] * R), N, c, T); }
      for (const [e, o] of [[0, 1], [q.length - 1, q.length - 2]]) { const T = norm(q[e].map((v, i) => v - q[o][i])), U = norm(kreuz(T, Math.abs(T[2]) > .9 ? [1, 0, 0] : [0, 0, 1])), V = kreuz(T, U), nd = Math.ceil(Math.PI * R * R / 2.4); if (nd < 1500) for (let i = 0; i < nd; i++) { const r = Math.sqrt((i + .5) / nd) * R, t = i * GOLD; setze(...q[e].map((v, j2) => v + (U[j2] * Math.cos(t) + V[j2] * Math.sin(t)) * r), T); } }
    } else if (k.form === 'figur') {   // Skelett aus Ketten [x,y,z,Dicke], darüber eine glatte Haut aus einem Stück
      const S = []; for (const kette of k.knochen) for (let i = 1; i < kette.length; i++) S.push({ a: kette[i - 1].map((v) => v * m), b: kette[i].map((v) => v * m) });
      for (const s of S) { s.d = [0, 1, 2].map((e) => s.b[e] - s.a[e]); s.q = s.d[0] ** 2 + s.d[1] ** 2 + s.d[2] ** 2 || 1e-6; s.l = Math.sqrt(s.q); }
      // Abstand zur Haut und ihre Richtung in einem Durchgang; nahe Ketten verschmelzen weich
      const K = .06 * m, F = [0, 0, 0, 0]; const feld = (x, y, z) => {
        let d = 1e9, gx = 0, gy = 1, gz = 0;
        for (const s of S) {
          const px = x - s.a[0], py = y - s.a[1], pz = z - s.a[2], t = Math.max(0, Math.min(1, (px * s.d[0] + py * s.d[1] + pz * s.d[2]) / s.q)), ex = px - s.d[0] * t, ey = py - s.d[1] * t, ez = pz - s.d[2] * t, l = Math.sqrt(ex * ex + ey * ey + ez * ez) || 1e-6, e = l - (s.a[3] + (s.b[3] - s.a[3]) * t);
          if (e > d + K) continue; const h = Math.max(0, Math.min(1, .5 + .5 * (d - e) / K)), g2 = h / l; d = d + (e - d) * h - K * h * (1 - h); gx = gx * (1 - h) + ex * g2; gy = gy * (1 - h) + ey * g2; gz = gz * (1 - h) + ez * g2;
        }
        const l = Math.sqrt(gx * gx + gy * gy + gz * gz) || 1; F[0] = d; F[1] = gx / l; F[2] = gy / l; F[3] = gz / l; return d;
      };
      for (const s of S) A += TAU * (s.a[3] + s.b[3]) / 2 * (s.l + s.a[3] + s.b[3]); n = gesamt(A * .8); const zelle = Math.max(1.35, Math.sqrt(A * .8 / n) * .93), da = new Set(); g = Math.max(2.1, zelle * 2.3);
      for (const s of S) {   // überreich abtasten, auf die Haut schieben, dann je Zelle nur ein Teilchen behalten
        const T = norm(s.d), U = norm(kreuz(T, Math.abs(T[2]) > .9 ? [1, 0, 0] : [0, 0, 1])), V = kreuz(T, U), anz = Math.min(90000, Math.ceil(TAU * (s.a[3] + s.b[3]) / 2 * (s.l + s.a[3] + s.b[3]) / (zelle * zelle) * 3.2));
        for (let i = 0; i < anz; i++) {
          const l = -s.a[3] + (s.l + s.a[3] + s.b[3]) * (i + .5) / anz, t = Math.max(0, Math.min(1, l / s.l)), R = s.a[3] + (s.b[3] - s.a[3]) * t, u = l < 0 ? -l : l > s.l ? l - s.l : 0, e = Math.sqrt(Math.max(0, R * R - u * u)), w = i * GOLD; const cu = Math.cos(w) * e, cv = Math.sin(w) * e, p = [s.a[0] + T[0] * l + U[0] * cu + V[0] * cv, s.a[1] + T[1] * l + U[1] * cu + V[1] * cv, s.a[2] + T[2] * l + U[2] * cu + V[2] * cv];
          if (feld(p[0], p[1], p[2]) < -R * .75 - K) continue; for (let o = 0; o < 5 && Math.abs(F[0]) > .35; o++) { const f = F[0]; p[0] -= F[1] * f; p[1] -= F[2] * f; p[2] -= F[3] * f; feld(p[0], p[1], p[2]); } if (Math.abs(F[0]) > 1) continue; const N = [F[1], F[2], F[3]];
          const z = ((Math.round(p[0] / zelle) + 2048) * 4096 + Math.round(p[1] / zelle) + 2048) * 4096 + Math.round(p[2] / zelle) + 2048; if (da.has(z)) continue; da.add(z);
          const bauch = k.ton2 == null ? 0 : Math.max(0, Math.min(1, (N[1] - .25) * 2.2)); setze(...p, N, bauch ? c.map((v, j) => v + (c2[j] - v) * bauch) : c, T);
        }
      }
    } else if (k.form === 'zahnrad') {   // echte Zähne: Der Radius wechselt zwischen Kopf und Fuß, Deckflächen und Mantel folgen dem Umriss
      const R = k.r[0] * m, H = Math.max(1.2, k.r[1] * m), Zn = k.zaehne, tief = Math.min(.24, 2.4 / Zn), loch = (k.loch === undefined ? .22 : k.loch) * R, um = (t) => R * (1 - tief + tief * Math.max(0, Math.min(1, .5 + 1.5 * Math.cos(Zn * t)))), LU2 = []; let ges = 0; const NS = Zn * 24; for (let i = 0; i <= NS; i++) { if (i) { const a = i / NS * TAU, b2 = (i - 1) / NS * TAU; ges += Math.hypot(Math.cos(a) * um(a) - Math.cos(b2) * um(b2), Math.sin(a) * um(a) - Math.sin(b2) * um(b2)); } LU2.push(ges); }
      const deck = Math.PI * (R * R * (1 - tief) - loch * loch), mantel = ges * 2 * H, innen = TAU * loch * 2 * H; A = 2 * deck + mantel + innen; n = Math.round(gesamt(A) * 1.25); g = Math.max(1.5, 1.7 * Math.sqrt(A / n));
      const nm = Math.round(n * mantel / A); let j = 0; for (let i = 0; i < nm; i++) { const l = (i + .5) / nm * ges; while (j < NS - 1 && LU2[j + 1] < l) j++; const a = (j + (l - LU2[j]) / (LU2[j + 1] - LU2[j] || 1)) / NS * TAU, d = .002, r = um(a), x = Math.cos(a) * r, z = Math.sin(a) * r, x2 = Math.cos(a + d) * um(a + d) - x, z2 = Math.sin(a + d) * um(a + d) - z; setze(x, ((i * .618034) % 1 * 2 - 1) * H, z, norm([z2, 0, -x2])); }
      const nd = Math.round(n * deck / A); for (const v of [1, -1]) for (let i = 0; i < nd * 1.18; i++) { const r = Math.sqrt((i + .5) / (nd * 1.18)) * R, a = i * GOLD; if (r > loch && r < um(a)) setze(Math.cos(a) * r, v * H, Math.sin(a) * r, [0, v, 0]); }
      const ni = Math.round(n * innen / A); for (let i = 0; i < ni; i++) { const a = i * GOLD; setze(Math.cos(a) * loch, ((i + .5) / ni * 2 - 1) * H, Math.sin(a) * loch, [-Math.cos(a), 0, -Math.sin(a)]); }
    } else if (k.form === 'reifen') {
      const R = k.r[0] * m, q = Math.max(1.1, k.r[1] * m); A = TAU * R * TAU * q; n = gesamt(A); g = Math.max(1.7, 1.75 * Math.sqrt(A / n));
      for (let i = 0; i < n; i++) { const t = (i + .5) / n * TAU, p = i * GOLD, e = R + Math.cos(p) * q; setze(Math.cos(t) * e, Math.sin(p) * q, Math.sin(t) * e, [Math.cos(t) * Math.cos(p), Math.sin(p), Math.sin(t) * Math.cos(p)], c, [-Math.sin(t), 0, Math.cos(t)]); }
    } else {   // ring: flache Scheibe mit Loch, von beiden Seiten sichtbar
      const r1 = k.r[0] * m, r2 = Math.max(k.r[1] * m, k.r[0] * m + 1.6), kp = k.kipp || 0; A = Math.PI * (r2 * r2 - r1 * r1); n = gesamt(A); g = Math.max(1.7, 1.75 * Math.sqrt(A / n));
      for (let i = 0; i < n; i++) { const r = Math.sqrt(r1 * r1 + (r2 * r2 - r1 * r1) * (i + .5) / n), t = i * GOLD, x = Math.cos(t) * r, z = Math.sin(t) * r; setze(x, z * Math.sin(kp), z * Math.cos(kp), [0, 0, 0]); }
    }
    if (k.licht) this.beleuchten(P, k.licht);
    if (k.glas) for (let i = 10; i < P.length; i += 11) { P[i] = 1.7; P[i - 1] = .98; }   // .98: wirft keinen Schatten
    if (!k.glas) for (let i = 0; i < P.length; i += 11) { const q = 1 + .07 * Math.sin(P[i] * .061 + P[i + 2] * .043 + 1.7) * Math.sin(P[i + 1] * .057 - P[i + 2] * .036 + id) + .03 * Math.sin(P[i] * .19 - P[i + 1] * .23 + P[i + 2] * .21); for (let j = 6; j < 9; j++) P[i + j] *= q; }   // große ruhige Flecken, damit Flächen nicht wie Plastik wirken
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9, sx = 0, sy = 0, sz = 0; const anz = P.length / 11, schritt = Math.max(1, Math.floor(anz / 90));
    for (let i = 0, q = 0; q < anz; q++, i += 11) { x0 = Math.min(x0, P[i]); x1 = Math.max(x1, P[i]); y0 = Math.min(y0, P[i + 1]); y1 = Math.max(y1, P[i + 1]); z0 = Math.min(z0, P[i + 2]); z1 = Math.max(z1, P[i + 2]); sx += P[i]; sy += P[i + 1]; sz += P[i + 2]; if (q % schritt === 0) { flaeche.push([P[i], P[i + 1], P[i + 2]]); if (q % (schritt * 3) === 0) this.proben.push([P[i], P[i + 1], P[i + 2]]); } }
    const K = this.kasten = this.kasten || [1e9, -1e9, 1e9, -1e9, 1e9, -1e9]; [x0, x1, y0, y1, z0, z1].forEach((v, i) => { K[i] = i & 1 ? Math.max(K[i], v) : Math.min(K[i], v); }); this.unten = Math.max(this.unten, y1); this.s.weit = Math.max(this.s.weit, 1.15 * Math.hypot(Math.max(-x0, x1), Math.max(-y0, y1), Math.max(-z0, z1)));
    this.groesse = [Math.max(this.groesse[0], -x0, x1), Math.max(this.groesse[1], -y0, y1), Math.max(this.groesse[2], -z0, z1)];
    const klein = (x1 - x0) * (y1 - y0) < 1500, laengs = k.form === 'rohr'; const stueck = this.s.teil(P, { id, spin: 1, zug: .7, dauer: 1, reihe: laengs ? undefined : (q, j) => (y1 - q[j + 1]) / (y1 - y0 || 1) });
    if (k.name) this.treffer.push({ id, name: k.name, wert: k.name, info: k.info, flaeche, d: (X, Y) => { const x = X + this.s.mitte[0], y = Y + this.s.mitte[1], nah = 7 + 2 * Math.sqrt(A / flaeche.length) * .35; let best = 1e9; for (const p of flaeche) { const q = this.s.schirm(...p), e = Math.hypot(x - q[0], y - q[1]); best = Math.min(best, e < Math.min(22, nah) ? -300 - q[2] + e * .5 : klein && e < 24 ? -260 - q[2] * .3 + e * 4 : e); } return klein && best < 0 ? best - 70 : best; } });
    // Gegen den Schwerpunkt beschriften; bei Rohren liegt er oft daneben, dort zählt die Wegmitte
    if (k.label && k.form === 'figur') { const d = k.knochen.flat().reduce((p, q) => (q[3] > p[3] ? q : p)).map((v) => v * m); this.festLabel(k.label, id, d.slice(0, 3), [-d[3], d[3], -d[3], d[3], -d[3], d[3]]); }   // zeigt auf die dickste Stelle, nicht ins Leere
    else if (k.label) this.festLabel(k.label, id, laengs ? weg : [sx / anz, sy / anz, sz / anz], laengs ? Array(3).fill([-k.r * m, k.r * m]).flat() : [x0, x1, y0, y1, z0, z1]);
    if (k.kreist) this.kreisen([stueck.liste], k.kreist, k.pos || [0, 0, 0], [id]); else if (k.lebt && this.R && this.R.length) this.beleben([stueck.liste], k.lebt, y1, [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], [id]);
  };

  // Beschriftung anlegen. Wo sie steht, rechnet festTakt in jedem Bild neu aus, damit sie dem Teil beim Drehen folgt.
  Z.festLabel = function (text, id, anker, [x0, x1, y0, y1, z0, z1]) {
    const bloss = (t) => t.replace(/^\d{1,2}[.):]?\s+(?=\D)/, ''); if (this.marken.some((m) => bloss(m.wort) === bloss(text) && Math.hypot(...m.anker.map((v, i) => v - anker[i])) < this.mass * .42 && (m.wort === text || bloss(m.wort) === m.wort || bloss(text) === text))) return;
    if (this.marken.some((m) => m.wort === text && Math.hypot(...m.anker.map((v, i) => v - anker[i])) < this.mass * .3)) return;   // dasselbe Wort an derselben Stelle steht nur einmal
    const wort = text, nr = this.marken.length; if (nr >= 14) return; const zahl = /^(\d{1,2})[.):]?\s+(?=\D|\d(?!\d\d(?!\d)))/.exec(text), kreis = zahl ? 25 : 0; if (zahl) text = text.slice(zahl[0].length);
    const px = 16, b = this.breite(text, px, 400) + kreis + 2, tinte = this.farbeOder(null), T = [], l = { nr, id, wort, nummer: zahl ? +zahl[1] : 0, anker, b, hx: (x1 - x0) / 2, hy: (y1 - y0) / 2, hz: ((z1 || 0) - (z0 || 0)) / 2, seite: 0, reihe: 0, x: null, y: 0, a: 0 };
    const grund = this.s.grund, platte = [], rund = []; 
    if (zahl) { for (let i = 0; i < 210; i++) { const w = i * GOLD, r = Math.sqrt((i + .5) / 210) * 9.6; rund.push(10 + Math.cos(w) * r, Math.sin(w) * r, 0, 0, 0, 0, ...tinte, 1, 2.2); } const Q = []; this.text(Q, zahl[1], 10, -8.4, { px: 13, gew: 800, farbe: grund, aus: 'mitte' }); T.push(...Q); }
    this.text(T, text, kreis, -10.5, { px }); const fest = (L, stufe) => { for (let i = 0; i < L.length; i += 11) { L[i + 3] = L[i]; L[i + 4] = L[i + 1]; L[i + 5] = stufe; L[i] = nr; L[i + 1] = L[i + 2] = 0; } }; { let k = 0; for (let i = 0; i < T.length; i += 11) if (k++ % 4 === 0) platte.push(T[i], T[i + 1], 0, 0, 0, 0, ...grund, .8, 6.5); }   // weicher Saum um die Buchstaben statt eines Kastens
    fest(T, -1); fest(platte, -2); fest(rund, -3); for (const v of rund) platte.push(v);
    for (let i = 0; i < 46; i++) T.push(nr, 0, 0, 0, 0, (i + .5) / 46, ...tinte, .75, 1.6); T.push(nr, 0, 0, 0, 0, 0, ...tinte, 1, 5.5);   // Punkt am Ziel
    this.marken.push(l); this.festTakt(0); this.s.teil(platte, { id, spin: 3, dauer: .7 }); this.s.teil(T, { id, spin: 3, zug: .3, dauer: .9 });
    const t = this.treffer.find((q) => q.id === id); if (t) this.treffer.push({ ...t, d: (X, Y) => (X > l.x - 8 && X < l.x + b + 8 && Math.abs(Y - l.y) < 15 ? -900 : 999) });   // auch das Wort ist antippbar
  };

  // Solange nach der Überschrift noch kein Teil da ist, schwebt die Wolke weiter. Mit dem ersten Teil zieht sie sich zusammen, es wird kurz dunkel, dann reißt sie auf.
  Z.schweben = function (gier, kipp) { const s = this.s, ziel = [s.yaw, s.kipp]; this.auf = null; s.kamX = s.kamY = 0; s.zoom = 1; this.zoomZiel = 0; s.yaw = gier; s.kipp = kipp; let u = 0, sog = -1; this.sog = () => { sog = 0; }; s.vorBild = (dt) => { u += dt; s.yaw += dt * (.55 + (sog >= 0 ? 5 : 0)); if (sog >= 0) { sog += dt; s.zoom = 1 - .52 * Math.min(1, Math.pow(sog / .26, 2)); } else s.zoom = 1 + .035 * Math.sin(u * 2.4); }; this.loslassen = () => { this.loslassen = this.sog = null; s.yaw = ziel[0]; s.kipp = ziel[1]; s.vorBild = (dt) => this.festTakt(dt); s.freigeben(); this.auftritt(); }; };
  Z.einsaugen = async function (warte) { if (!this.sog) return; const s = this.s; this.sog(); s.blendeTempo = 13; s.blendeZiel = .12; await warte(330); if (!this.loslassen) { s.blendeZiel = 1; return; } this.loslassen(); s.blendeTempo = 4.5; s.blendeZiel = 1; };
  // Auftritt: Die Kamera startet dicht dran und seitlich, fliegt zurück und kommt zur Ruhe, während sich alles baut
  Z.auftritt = function () { const s = this.s; this.auf = null; s.kamY = s.kamX = 0; if (matchMedia('(prefers-reduced-motion: reduce)').matches) return; this.auf = 0; s.zoom = 2.1; this.zoomZiel = 1; };
  Z.festTakt = function (dt) {
    if (this.auf !== null && this.auf !== undefined) { this.auf += dt; const t = this.auf, e = Math.exp(-t * 1.5) * (1 + t * 1.5); this.s.kamY = -2.1 * e; this.s.kamX = -.5 * e; if (t > 6) { this.auf = null; this.s.kamY = this.s.kamX = 0; } }
    const s = this.s, weich = dt ? Math.min(1, dt * 7) : 1, rand = this.r, c = Math.abs(s.R[0]), q = Math.abs(s.R[6]);
    if (this.film) this.film(dt); else if (this.zoomZiel && Math.abs(this.zoomZiel - s.zoom) > .002) s.zoom += (this.zoomZiel - s.zoom) * Math.min(1, dt * 2.5); else this.zoomZiel = 0;
    if (this.urZiel && !this.film) s.ur = s.ur.map((v, i) => v + (this.urZiel[i] - v) * Math.min(1, dt * 2.5));
    const M = this.marken, saum = this.hochPx ? Math.min(this.halb - 11, this.hochPx * s.zoom + 40) : this.halb - 11; for (const l of M) { if (l.leben && s.lebMix > .01 && !this.zerlegt) { l.anker = window.Leben.punkt(l.leben, l.ruhe, s.zeit, s.lebMix); } const p = s.schirm(...l.anker); l.px = p[0] - s.mitte[0]; l.py = p[1] - s.mitte[1]; l.pz = p[2]; }
    if (this.seitlich) {
      // Seite nach der Lage im Bild; erst deutlich jenseits der Mitte wird gewechselt, damit nichts flackert
      for (const l of M) if (!l.seite) { const nah = Math.abs(l.px) < this.rand * .15, li = M.filter((k) => k.seite < 0).length, re = M.filter((k) => k.seite > 0).length; l.seite = nah ? (li <= re ? -1 : 1) : Math.sign(l.px); } else if (l.px * l.seite < -Math.max(14, this.rand * .16)) l.seite = -l.seite;
      for (const seite of [-1, 1]) {
        const L = M.filter((l) => l.seite === seite).sort((a, b) => a.py - b.py), o = -this.halb + 10, u = this.halb - 10; L.forEach((l, i) => { l.zy = Math.max(o, l.py, i ? L[i - 1].zy + 25 : -1e9); });
        for (let i = L.length - 1, g = u; i >= 0; i--, g -= 25) { L[i].zy = Math.min(L[i].zy, g); g = Math.min(g, L[i].zy); }
        for (const l of L) { const innen = Math.max(4, Math.min(rand - l.b, this.rand * s.zoom + 8)); l.zx = seite < 0 ? -innen - l.b : innen; }
      }
    } else {
      for (const l of M) if (!l.seite) l.seite = l.py < 0 ? -1 : 1;
      // Zwei Zeilen oben, zwei unten. Wird eine Seite zu voll, wechselt das Schild, das der Mitte am nächsten ist.
      const voll = (seite) => M.reduce((v, l) => v + (l.seite === seite ? l.b + 12 : 0), 0), platz = rand * 4 * .86;
      for (const seite of [-1, 1]) for (let i = 0; i < 6 && voll(seite) > platz && voll(-seite) < voll(seite) - 60; i++) M.filter((l) => l.seite === seite).sort((p, q) => p.py * seite - q.py * seite)[0].seite = -seite;
      for (const seite of [-1, 1]) {
        // Zeilen von außen nach innen. Ein Schild nimmt die erste, in der es neben den anderen Platz hat, und bleibt möglichst in seiner.
        const R = [[], [], []]; for (const l of M.filter((k) => k.seite === seite).sort((p, q) => p.px - q.px)) {
          const x = Math.max(-rand, Math.min(rand - l.b, l.px - l.b / 2)), ende = (r) => (R[r].length ? R[r][R[r].length - 1].zx + R[r][R[r].length - 1].b + 10 : -1e9), geht = (r) => ende(r) <= x + (r === l.reihe ? 6 : 0), eng = (r) => Math.max(x, ende(r)) + l.b <= rand;
          const r = [l.reihe, 0, 1, 2].find(geht) ?? [0, 1, 2].filter(eng).sort((p, q) => ende(p) - ende(q))[0] ?? [0, 1, 2].sort((p, q) => ende(p) - ende(q))[0]; l.reihe = r; l.zx = Math.max(x, ende(r)); R[r].push(l);
        }
        R.forEach((L, r) => { let g = rand; for (let i = L.length - 1; i >= 0; i--) { L[i].zx = Math.max(-rand, Math.min(L[i].zx, g - L[i].b)); g = L[i].zx - 11; L[i].zy = (saum - r * 25) * seite; } });
      }
    }
    // Liegt die Stelle hinter dem Körper, zeigte ihre Linie auf etwas Falsches. Dann verschwindet das Schild, bis sie wieder vorn ist.
    this.sichtNr = (this.sichtNr || 0) + 1; if (this.sichtNr % 6 === 0 && this.proben) for (const l of M) if (l.haut) { let vorn = 0; const tief = this.rand * .16 * s.zoom; for (const p of this.proben) { const q = s.schirm(...p); if (q[2] > l.pz + tief && Math.abs(q[0] - s.mitte[0] - l.px) < 11 && Math.abs(q[1] - s.mitte[1] - l.py) < 11 && ++vorn > 1) break; } l.weg = vorn > 1; }
    for (const l of M) { l.sicht = (l.sicht === undefined ? 1 : l.sicht) + ((l.weg ? 0 : 1) - (l.sicht === undefined ? 1 : l.sicht)) * Math.min(1, dt * 6);
      const erst = l.x === null; l.x = erst ? l.zx : l.x + (l.zx - l.x) * weich; l.y = erst ? l.zy : l.y + (l.zy - l.y) * weich; l.a = (.6 + .4 * Math.max(0, Math.min(1, 1 + (l.pz + 12) / (this.rand * .5)))) * (this.auf === null || this.auf === undefined ? 1 : Math.max(0, Math.min(1, (this.auf - 1.55 - l.nr * .09) / .35))) * l.sicht * Math.max(0, 1 - s.knall * 7) * (this.filmMix = Math.max(0, Math.min(1, (this.filmMix === undefined ? 1 : this.filmMix) + (this.film ? -dt : dt) * 2.5 / Math.max(1, M.length))));
      const bx = this.seitlich ? (l.x + l.b / 2 < l.px ? l.x + l.b + 4 : l.x - 4) : Math.max(l.x + 6, Math.min(l.x + l.b - 6, l.px)), by = this.seitlich ? l.y : l.y - l.seite * 11;
      // Die Linie endet am sichtbaren Rand des Teils, nicht in seiner Mitte
      const dx = bx - l.px, dy = by - l.py, hx = (l.hx * c + l.hz * q) * s.zoom, hy = l.hy * s.zoom, f = Math.min(.85, .9 / (Math.hypot(dx / Math.max(2, hx), dy / Math.max(2, hy)) || 1));
      s.linien.set([l.px + dx * f, l.py + dy * f, bx, by], l.nr * 4); s.texte.set([l.x, l.y, l.a], l.nr * 3);
    }
  };

  // Gepunktete Bühne unter dem Modell. Hell: der Schatten als Druckraster. Dunkel: ein Lichtkreis, in den der Schatten fällt.
  Z.buehne = function () {
    if (this.boden || !this.groesse[0]) return; this.boden = true; if (this.formen && this.formen.some((i) => window.FORMEN[i].frei)) return;   // Im All gibt es keinen Boden
    const R = Math.max(this.groesse[0], this.groesse[2]) * 1.34 + 12, r = Math.max(3.2, R / 48), y = this.unten + 1.5, P = [], g = this.s.grund, t = this.farbeOder(null);
    const c = this.s.hell ? g.map((v, i) => v * .74 + t[i] * .12) : g.map((v, i) => v * 1.25 + (this.ton(1)[i] * .6 + t[i] * .4 - v) * .1);
    for (let j = Math.ceil(-R / r * 1.155); j * r * .866 < R; j++) for (let i = Math.ceil(-R / r) - 1; i * r < R; i++) { const x = (i + (j & 1) / 2) * r, z = j * r * .866, d = Math.hypot(x, z) / R; if (d < 1) P.push(x, y, z, 0, -1, 0, ...c, Math.min(1, (1 - d) * 2.4), r * 1.18); }
    this.s.weit = Math.max(this.s.weit, R * 1.05); this.s.boden = y; this.s.teil(P, { id: 9997, spin: 1.2, zug: .5, dauer: .9, reihe: (p, q) => Math.hypot(p[q], p[q + 2]) / R });
  };
  // Ist das Modell fertig, wächst oder schrumpft es auf den Platz, den es wirklich braucht
  Z.einpassen = function () {
    if (!this.kasten) return; this.buehne(); const K = this.kasten, g = [0, 2, 4].map((i) => (K[i + 1] - K[i]) / 2), b = this.r; this.urZiel = [0, 2, 4].map((i) => (K[i] + K[i + 1]) / 2);
    // Wie viel Platz braucht es wirklich, auch wenn es hin und her wiegt? Gemessen an Stichproben aller Teile, mit Perspektive
    let breit = 1, hoch = 1; const ur = this.urZiel, ck = Math.cos(this.s.kipp), sk = Math.sin(this.s.kipp); for (const dy of [-.7, -.35, 0, .35, .7].map((v) => v * this.s.wiegen)) { const a = Math.cos(this.s.yaw + dy), c = Math.sin(this.s.yaw + dy); for (const p of this.proben) { const x = p[0] - ur[0], y = p[1] - ur[1], z = p[2] - ur[2], X = a * x + c * z, Z = -c * x + a * z, Y = ck * y - sk * Z, T = sk * y + ck * Z, f = 1000 / Math.max(500, 1000 - T); breit = Math.max(breit, Math.abs(X) * f); hoch = Math.max(hoch, Math.abs(Y) * f); } } breit += 3; hoch += 3;
    const wortB = Math.max(0, ...this.marken.map((l) => l.b)), neben = Math.min((b - Math.max(26, wortB * .84)) / breit, (this.halb - 4) / hoch), drum = Math.min((b + 2) / breit, (this.halb - (this.marken.length ? 46 : 6)) / hoch);
    // Schilder dorthin, wo das Modell größer bleiben kann: an die Seiten oder nach oben und unten
    const seitlich = neben >= drum * .9; if (seitlich !== !!this.seitlich) { this.seitlich = seitlich; for (const l of this.marken) { l.seite = 0; l.reihe = 0; } }
    this.zoomZiel = Math.max(.6, Math.min(2.6, (seitlich ? neben : drum) * 1.01)); this.rand = breit; this.hochPx = hoch; };

  // Zerlegen: Hat das Modell mehrere Teile, gleiten sie auseinander und bleiben so stehen. Ein einzelner Körper löst sich in eine schwebende Wolke auf. Noch einmal holt alles zurück.
  Z.zerlegen = function () {
    const s = this.s, Q = s.d[6], B = s.d[1]; if (this.zerlegt) { s.lebZiel = this.zerlegt.ziel ? 1 : 0; this.zerlegt.ziel = this.zerlegt.ziel ? 0 : 1; s.knallZiel = this.zerlegt.wolke && this.zerlegt.ziel ? .2 : 0; s.knallHalt = true; return; }
    const T = new Map(); for (let i = 0; i < s.N; i++) { const id = Q[i * 3 + 1], sp = B[i * 4 + 3]; if (id > 0 && id < 8900 && sp > .5 && sp < 1.1 && Q[i * 3 + 2] <= 0) { let e = T.get(id); if (!e) T.set(id, e = { I: [], c: [0, 0, 0] }); e.I.push(i); for (let j = 0; j < 3; j++) e.c[j] += B[i * 4 + j]; } }
    s.lebZiel = 0; const L = [...T].filter(([, e]) => e.I.length > 60), z = this.zerlegt = { ziel: 1, t: 0, wolke: L.length < 3, teile: [] }; if (z.wolke) { s.knallHalt = true; s.knallZiel = .2; return; }
    const R = this.rand || 100; L.forEach(([id, e], k) => { e.c = e.c.map((v) => v / e.I.length); const d = e.c.map((v, j) => v - s.ur[j]), l = Math.hypot(...d), n = l < R * .06 ? [Math.cos(k * 2.4) * .5, Math.sin(k * 2.4) * .5, .9] : d.map((v) => v / l), w = R * (.2 + .42 * Math.min(1, l / R)); z.teile.push({ I: e.I, o: Float32Array.from(e.I.flatMap((i) => [B[i * 4], B[i * 4 + 1], B[i * 4 + 2]])), v: n.map((q) => q * w), M: (this.marken || []).filter((m) => m.id === id).map((m) => [m, m.anker.slice()]) }); });
    for (const m of this.marken || []) if (!z.teile.some((t) => t.M.some(([q]) => q === m))) { let b = null, bd = 1e9; for (const t of z.teile) for (let i = 0; i < t.I.length; i += 25) { const d = Math.hypot(t.o[i * 3] - m.anker[0], t.o[i * 3 + 1] - m.anker[1], t.o[i * 3 + 2] - m.anker[2]); if (d < bd) { bd = d; b = t; } } if (b) b.M.push([m, m.anker.slice()]); }
    const alt = s.vorBild; s.vorBild = (dt) => { if (alt) alt(dt); if (this.zerlegt !== z || Math.abs(z.ziel - z.t) < .002) return; z.t += (z.ziel - z.t) * Math.min(1, dt * 5.5); if (Math.abs(z.ziel - z.t) < .003) z.t = z.ziel; for (const t of z.teile) { t.I.forEach((i, k) => { for (let j = 0; j < 3; j++) B[i * 4 + j] = t.o[k * 3 + j] + t.v[j] * z.t; }); for (const [m, a] of t.M) m.anker = a.map((v, j) => v + t.v[j] * z.t); } s.neu.add(1); s.altK = NaN; s.fertigUm = Math.max(s.fertigUm || 0, s.zeit + .1); };
    this.zoomZiel = s.zoom * .8;
  };

  // Wohin die Schärfe springt: die angetippte Stelle der Oberfläche, bei einem Schild das Teil, auf das es zeigt
  Z.scharfOrt = function (t, X, Y) {
    if (t.anker) return t.anker; if (!t.flaeche || !t.flaeche.length) return null; const s = this.s; let b = null, bd = 1e9, m = null, mz = -1e9;
    for (const p of t.flaeche) { const q = s.schirm(...p), d = Math.hypot(X + s.mitte[0] - q[0], Y + s.mitte[1] - q[1]) - q[2] * .25; if (d < bd) { bd = d; b = p; } if (q[2] > mz) { mz = q[2]; m = p; } }
    return bd < 60 ? b : m;
  };
  // Schild an einer Stelle eines Körpers, zum Beispiel am Rüssel einer Figur aus einem Guss
  Z.marke = function (k) {
    if (!ki(this)) return; const id = this.s.naechste++, p = k.pos.map((v) => v * this.mass); let nah = 1e9, ziel = null; for (const q of [...(this.proben || []), ...(this.wege || [])]) { const d = Math.hypot(q[0] - p[0], q[1] - p[1], (q[2] - p[2]) * .6); if (d < nah) { nah = d; ziel = q; } } if (ziel && nah > this.mass * .07 && nah < this.mass * .7) for (let j = 0; j < 3; j++) p[j] = ziel[j];   // zeigt ein Schild ins Leere, rastet es am nächsten Teil ein
    this.s.naechste = Math.max(this.s.naechste, id + 1);
    if (k.name) this.treffer.push({ id, name: k.name, wert: k.name, info: k.info, anker: p, d: (X, Y) => { const q = this.s.schirm(...p), e = Math.hypot(X + this.s.mitte[0] - q[0], Y + this.s.mitte[1] - q[1]); return e < 26 ? -400 + e * 4 : 999; } });
    this.festLabel(k.label || k.name, id, p, [-3, 3, -3, 3, -3, 3]);
  };
  const alt = Z.koerper, altStrom = Z.strom, ki = (z) => z.k && z.k.ki && z.art === 'modell';
  Z.koerper = function (k) { if (ki(this)) this.fest(k); else alt.call(this, k); };
  Z.strom = function (k) {
    altStrom.call(this, k); if (ki(this)) (this.wege = this.wege || []).push(...this.pfad(k.pfad.map((v) => v.map((x) => x * this.mass)), 24)); if (ki(this) && k.tempo) this.stromBeleben(this.s.naechste - 1, k.tempo); if (!ki(this) || !(k.name || k.label)) return;
    const id = this.s.naechste - 1, q = this.pfad(k.pfad.map((v) => v.map((x) => x * this.mass)), 24), M = q[12];
    if (k.name) this.treffer.push({ id, name: k.name, wert: k.name, info: k.info, d: (X, Y) => { let best = 1e9; for (const p of q) { const s = this.s.schirm(...p); best = Math.min(best, Math.hypot(X + this.s.mitte[0] - s[0], Y + this.s.mitte[1] - s[1])); } return best < 13 ? -260 + best : best; } });
    if (k.label) this.festLabel(k.label, id, M, [-4, 4, -4, 4, -4, 4]);
  };
})();
