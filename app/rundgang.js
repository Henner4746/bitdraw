/* Rundgang: Jede Antwort wird zum kleinen Film. Die Kamera fliegt von Teil zu Teil, stellt scharf und erzählt, was dort steht.
   Bei Mathe und Balken wandert statt der Kamera das Licht. Tippen rechts: weiter, links: zurück, halten: Pause. */
(() => {
  'use strict';
  const $ = (q) => document.querySelector(q), weich = (t) => t * t * t * (t * (t * 6 - 15) + 10), H = window.Huelle;
  const sprache = (t) => (/[ğışİ]/.test(t) ? 'tr-TR' : /\b(the|and|is|of|your|with)\b/i.test(t) && !/\b(der|die|das|und|ist|ein)\b/i.test(t) ? 'en-US' : 'de-DE');
  const sprechbar = (t) => t.replace(/([a-z])₁/gi, '$1 eins').replace(/([a-z])₂/gi, '$1 zwei').replace(/±/g, ' plus oder minus ').replace(/\s=\s/g, ' gleich ').replace(/\s:\s/g, ' geteilt durch ').replace(/\s\+\s/g, ' plus ').replace(/[²]/g, ' hoch 2').replace(/³/g, ' hoch 3').replace(/·/g, ' mal ').replace(/≈/g, ' ungefähr ').replace(/−/g, ' minus ').replace(/√\(?([^)\s]+)\)?/g, 'Wurzel aus $1').replace(/([A-Za-z])_([A-Za-z0-9]+)/g, '$1 $2').replace(/→/g, ', also ').replace(/\s+/g, ' ').trim();
  let lauf = null, stimmeFertig = null; window.vomSprecher = () => { if (stimmeFertig) { const f = stimmeFertig; stimmeFertig = null; f(); } };
  function sagen(t, ja) { stumm(); if (!ja || !window.Klang.an()) return false; const s = sprechbar(t); if (H && H.sprich) { H.sprich(s, sprache(t)); return true; } if (window.speechSynthesis && !H) { const u = new SpeechSynthesisUtterance(s); u.lang = sprache(t); u.rate = 1.02; u.onend = () => window.vomSprecher(); speechSynthesis.speak(u); return true; } return false; }
  function stumm() { stimmeFertig = null; if (H && H.sprichStopp) H.sprichStopp(); else if (window.speechSynthesis) speechSynthesis.cancel(); }

  // Welche Halte gibt es? Beschriftete Stellen zuerst nach ihrer Nummer, sonst in der Reihenfolge, in der sie gezeichnet wurden.
  function halte(z) {
    if (z.reise) return z.reise.S.map((q, i) => ({ id: 0, titel: q.name + ' · ' + window.Reise.groesse(q.groesse), info: q.info || '', stufe: i, nr: i }));
    const M = z.marken || [], L = []; for (const t of z.treffer) { if (!t.info || L.some((q) => q.info === t.info)) continue; const m = M.find((q) => q.id === t.id), nr = m && m.nummer ? m.nummer : 99; L.push({ id: t.id, titel: (m && m.wort && z.art === 'modell' ? m.wort.replace(/^\d{1,2}[.):]?\s+/, '')   : '') || (/^(balken|linie)$/.test(z.art) && t.wert && t.wert !== t.name ? `${t.name}: ${t.wert}` : t.wert || t.name), name: t.name, info: t.info, m, t, nr }); }
    return L.map((q, i) => [q, i]).sort((a, b) => a[0].nr - b[0].nr || a[1] - b[1]).map((q) => q[0]).slice(0, 8);
  }
  const moeglich = (z) => halte(z).length >= 2;

  function starten({ z, s, a, ende, ton }) {
    const L = halte(z); if (L.length < 2 || lauf) return false; const raum = s.fest && z.art === 'modell' && z.marken, satz = $('#satz').textContent.trim().split(/(?<=[a-zäöüßğışç0-9)²³%“]{2}[.!?])\s+(?=[A-ZÄÖÜİŞÇ„])/), kopf = (z.k && z.k.titel) || a.frage;
    const S = z.reise ? L : [{ titel: kopf, info: satz[0] || '' }, ...L, { titel: satz.length > 1 ? '' : kopf, info: satz.slice(1).join(' ') || (z.k && z.k.unter) || '', schluss: true }].filter((q) => q.titel || q.info);
    const F = $('#film'), B = $('#film-balken'), T = $('#film-titel'), I = $('#film-text'), alt = { mitte: s.mitte.slice(), saum: s.saum, ur: s.ur.slice(), zoom: s.zoom, wiegen: s.wiegen, kipp: s.kipp }, R = z.rand || 120; let stimme = ton.stimme;
    B.replaceChildren(...S.map(() => document.createElement('i'))); F.hidden = false; document.body.dataset.film = ''; $('#film-ton').setAttribute('aria-pressed', stimme);
    const von = { ur: s.ur.slice(), zoom: s.zoom, y: 0, x: 0, m: s.mitte.slice(), sc: 0 }, jetzt = { ...von, ur: von.ur.slice(), m: von.m.slice() }; let ziel = null, t = 0, flug = 1.7, nr = -1, uhr = 0, dauer = 4, warten = false, pause = false, zu = false, drift = 0, frei = false;
    s.drehX = s.drehY = 0; z.zoomZiel = 0; z.urZiel = null; const marken = z.marken;
    const mitteFilm = [s.W / 2, s.H * .41];
    function hin(k) {
      if (k < 0) k = 0; if (k >= S.length) { schliessen(); return; } nr = k; const q = S[k]; uhr = 0; t = 0; Object.assign(von, jetzt, { ur: jetzt.ur.slice(), m: jetzt.m.slice() }); warten = false;
      [...B.children].forEach((e, i) => { e.style.setProperty('--voll', i < k ? 1 : 0); }); F.classList.remove('rein'); void F.offsetWidth; T.textContent = q.titel; I.textContent = q.info; F.classList.add('rein'); dauer = Math.max(3.4, 2 + (q.titel.length + q.info.length) * .052);
      ziel = { ur: alt.ur.slice(), zoom: alt.zoom * (q.schluss ? 1.04 : .96), y: 0, x: 0, m: mitteFilm, sc: 0 }; drift = q.schluss ? .42 : k % 2 ? .07 : -.07; flug = k ? 1.75 : 1.2;
      if (raum && q.id) { const fl = !q.m && q.t && q.t.flaeche, ganz = fl && fl.length > 8 && Math.max(...fl.map((v) => Math.hypot(...v.map((e, i) => e - alt.ur[i])))) > R * .72, p = ganz ? null : q.m ? q.m.anker.slice() : z.scharfOrt(q.t, 0, 0); if (ganz) { ziel.zoom = alt.zoom * 1.12; ziel.y = -.5; drift = .1; } if (p) { const d = p.map((v, i) => v - alt.ur[i]), N = q.m && q.m.normale, h = N ? [N[0] + d[0] / R * .25, N[1], N[2] + d[2] / R * .25] : d, w = Math.atan2(-h[0], N ? h[2] : Math.max(.001, h[2])) - s.yaw, dy = Math.atan2(Math.sin(w), Math.cos(w)); ziel.ur = alt.ur.map((v, i) => v + d[i] * .86); ziel.zoom = alt.zoom * (Math.min(2.5, 1.65 + .6 * Math.min(1, Math.hypot(...d) / R))); ziel.y = Math.max(-1.5, Math.min(1.5, dy * (N ? .82 : .8))); ziel.x = Math.max(-.62, Math.min(.3, d[1] / R * .3 - .06)); s.scharf = p; ziel.sc = .85; ziel.p = p; ziel.q = q; } }
      if (z.reise) { z.reiseZiel(k); if (z.beiRollen) z.beiRollen(k); } else if (!raum) s.fokus = q.id || 0; window.Klang.spiele(k ? 'flug' : 'einschlag'); setTimeout(() => { if (lauf && nr === k && k) window.Klang.spiele('halt'); }, flug * 620);
      setTimeout(() => { if (!lauf || nr !== k || pause) return; if (sagen((q.titel ? q.titel + '. ' : '') + q.info, stimme)) { warten = true; window.Klang.leiser(true); stimmeFertig = () => { warten = false; window.Klang.leiser(false); dauer = Math.min(dauer, uhr + .9); }; } }, k ? 700 : 500);
    }
    const takt = (dt) => {   // übernimmt die Kamera, solange der Film läuft
      if (!ziel) return; if (!pause) { t = Math.min(1, t + dt / flug); uhr += dt; } const e = weich(t), bogen = Math.sin(Math.PI * e) * (raum && nr ? .22 : 0);
      for (const k of ['y', 'x', 'sc']) jetzt[k] = von[k] + (ziel[k] - von[k]) * e; jetzt.zoom = (von.zoom + (ziel.zoom - von.zoom) * e) * (1 - bogen); for (let j = 0; j < 3; j++) jetzt.ur[j] = von.ur[j] + (ziel.ur[j] - von.ur[j]) * e; for (let j = 0; j < 2; j++) jetzt.m[j] = von.m[j] + (ziel.m[j] - von.m[j]) * e;
      if (raum) { s.ur = jetzt.ur.slice(); s.zoom = jetzt.zoom; s.kamY = jetzt.y + drift * uhr * .55; s.kamX = jetzt.x; s.scharfMix = jetzt.sc; s.scharfZiel = jetzt.sc; s.mitte = jetzt.m.slice(); if (ziel.q && ziel.q.m) s.scharf = ziel.q.m.anker.slice(); }
      if (zu) { if (t >= 1) fertig(); return; } const anteil = Math.min(1, uhr / dauer); if (warten && uhr > 4 + (T.textContent.length + I.textContent.length) * .11) { warten = false; window.Klang.leiser(false); }   // meldet sich die Stimme nicht zurück, geht es trotzdem weiter
      if (B.children[nr]) B.children[nr].style.setProperty('--voll', warten ? Math.min(.96, anteil) : anteil); if (uhr >= dauer && !warten && !pause) hin(nr + 1);
    };
    function schliessen() { if (zu) return; zu = true; stumm(); window.Klang.teppich(false); t = 0; uhr = 0; drift = 0; flug = .9; Object.assign(von, jetzt, { ur: jetzt.ur.slice(), m: jetzt.m.slice(), y: raum ? s.kamY : 0 }); ziel = { ur: alt.ur, zoom: alt.zoom, y: 0, x: 0, m: alt.mitte, sc: 0 }; F.classList.remove('rein'); delete document.body.dataset.film; s.titelZiel = 1; s.dunkler = 0; s.saum = alt.saum; if (!raum) { s.fokus = 0; fertig(); } }
    function fertig() { if (frei) return; frei = true; F.hidden = true; lauf = null; z.film = null; if (raum) { s.ur = alt.ur; s.zoom = alt.zoom; s.kamY = s.kamX = 0; s.mitte = alt.mitte; s.scharfZiel = 0; } ende(); }
    lauf = { hin: (d) => { stumm(); hin(d < 0 && uhr > 2.5 ? nr : nr + d); }, zu: schliessen, sofort: () => { stumm(); window.Klang.teppich(false); zu = true; delete document.body.dataset.film; s.fokus = 0; s.titelZiel = 1; s.dunkler = 0; s.saum = alt.saum; fertig(); }, pause: (j) => { pause = j; F.classList.toggle('pause', j); if (j) stumm(); else warten = false; }, stimme: () => { stimme = !stimme; ton.setzen(stimme); $('#film-ton').setAttribute('aria-pressed', stimme); if (!stimme) { stumm(); warten = false; } else hin(nr); }, wo: () => [nr, S.length] };
    s.saum = raum || z.reise ? s.H * .74 : alt.saum; s.titelZiel = 0; s.dunkler = .5; z.film = takt; if (!raum) { const v = s.vorBild; s.vorBild = (dt) => { if (v) v(dt); if (z.film) z.film(dt); else s.vorBild = v; }; } void marken; window.Klang.teppich(true); hin(0); return true;
  }
  window.Rundgang = { sprich: (t, f) => { if (!sagen(t, true)) return false; stimmeFertig = f; return true; }, stumm, starten, moeglich, laeuft: () => !!lauf, weiter: (d) => lauf && lauf.hin(d), zu: () => lauf && lauf.zu(), sofort: () => lauf && lauf.sofort(), pause: (j) => lauf && lauf.pause(j), stimme: () => lauf && lauf.stimme(), wo: () => (lauf ? lauf.wo() : null) };
})();
