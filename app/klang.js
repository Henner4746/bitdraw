/* Klang: alles live erzeugt, keine Dateien. Rauschen für den Flug, ein weicher Einschlag mit Glasperlen, ein leiser Teppich im Rundgang.
   Still, wenn das Handy stumm ist oder der Ton im Profil aus ist. */
(() => {
  'use strict';
  let c = null, aus = null, hall = null, rauschen = null, bett = null, an = true; const H = window.Huelle, TONART = { galaxie: 0, tafel: 0, halbton: 0, mathe: 0, glut: -2, natur: 3, wald: 3, meer: -4, feuer: -5, pixel: 5, antike: -7, beere: 2, herz: -2 };
  const hz = (halb) => 220 * Math.pow(2, halb / 12), LEITER = [0, 3, 7, 10, 12, 15, 19, 22, 24];
  const erlaubt = () => { try { return an && !document.hidden && !(H && H.leise && H.leise()); } catch (e) { return an; } };
  function bereit() {
    if (!c) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return false; c = new A(); aus = c.createDynamicsCompressor(); const g = c.createGain(); g.gain.value = 2.1; aus.connect(g); g.connect(c.destination);
      const n = c.sampleRate * 2.6, b = c.createBuffer(2, n, c.sampleRate); for (let k = 0; k < 2; k++) { const d = b.getChannelData(k); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.2); } hall = c.createConvolver(); hall.buffer = b; const h = c.createGain(); h.gain.value = .5; hall.connect(h); h.connect(aus);
      const m = c.sampleRate * 2, r = c.createBuffer(1, m, c.sampleRate), q = r.getChannelData(0); let l = 0; for (let i = 0; i < m; i++) { l = l * .97 + (Math.random() * 2 - 1) * .03; q[i] = l * 9; } rauschen = r; }
    if (c.state === 'suspended') c.resume().catch(() => {}); return c.state !== 'closed';
  }
  const zug = (p, L) => { p.cancelScheduledValues(c.currentTime); for (const [t, v, art] of L) art ? p.exponentialRampToValueAtTime(Math.max(1e-4, v), c.currentTime + t) : p.setValueAtTime(Math.max(1e-4, v), c.currentTime + t); };
  function ton(f, dauer, laut, o = {}) { const s = c.createOscillator(), g = c.createGain(), p = c.createStereoPanner(), t = o.ab || 0; s.type = o.form || 'sine'; s.frequency.setValueAtTime(f, c.currentTime + t); if (o.bis) s.frequency.exponentialRampToValueAtTime(o.bis, c.currentTime + t + dauer * .8); g.gain.setValueAtTime(1e-4, c.currentTime + t); g.gain.exponentialRampToValueAtTime(laut, c.currentTime + t + (o.an || .008)); g.gain.exponentialRampToValueAtTime(1e-4, c.currentTime + t + dauer); p.pan.value = o.pan || 0; s.connect(g); g.connect(p); p.connect(aus); if (o.hall !== 0) p.connect(hall); s.start(c.currentTime + t); s.stop(c.currentTime + t + dauer + .05); }
  function wind(dauer, von, mitte, bis, laut, r = 1) { const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), p = c.createStereoPanner(); s.buffer = rauschen; s.loop = true; f.type = 'bandpass'; f.Q.value = .9; zug(f.frequency, [[0, von], [dauer * .55, mitte, 1], [dauer, bis, 1]]); zug(g.gain, [[0, 1e-4], [dauer * .5, laut, 1], [dauer, 1e-4, 1]]); p.pan.setValueAtTime(-.6 * r, c.currentTime); p.pan.linearRampToValueAtTime(.5 * r, c.currentTime + dauer); s.connect(f); f.connect(g); g.connect(p); p.connect(aus); p.connect(hall); s.start(); s.stop(c.currentTime + dauer + .05); }
  let grund = 0, zuletzt = {};
  const SPIEL = {
    sog: () => { wind(.9, 240, 900, 3200, .1, -1); ton(hz(grund - 12), .9, .05, { bis: hz(grund), an: .5 }); },
    flug: () => { wind(1.7, 420, 2600, 380, .13); },
    einschlag: () => { ton(92, .6, .26, { bis: 40, hall: 0 }); ton(310, .22, .13, { bis: 120, hall: 0, form: 'triangle' });   // der obere Anteil trägt auch auf kleinen Lautsprechern
      [0, 2, 3, 5, 7].forEach((i, k) => ton(hz(grund + 12 + LEITER[i]), 1.9 - k * .12, .035, { ab: .05 + k * .055, pan: (k - 2) * .3 })); },
    tipp: () => { ton(hz(grund + 24 + LEITER[Math.floor(Math.random() * 5)]), .35, .085, { pan: Math.random() - .5 }); },
    zerlegen: () => { wind(1.1, 2400, 700, 200, .12); ton(70, .5, .16, { bis: 46 }); ton(240, .3, .09, { bis: 110, form: 'triangle' }); [8, 6, 4, 2].forEach((i, k) => ton(hz(grund + 12 + LEITER[i]), .9, .028, { ab: k * .05 })); },
    halt: () => { [0, 2].forEach((i, k) => ton(hz(grund + LEITER[i] + 12), 1.5, .042, { ab: k * .07, an: .02 })); },
    gut: () => { ton(hz(grund + 24), .5, .042); ton(hz(grund + 31), .8, .042, { ab: .09 }); },
  };
  function spiele(n) { if (!SPIEL[n] || !erlaubt()) return; const t = performance.now(); if (t - (zuletzt[n] || -1e4) < 90) return; zuletzt[n] = t; try { if (bereit()) SPIEL[n](); } catch (e) { /* ohne Ton geht alles weiter */ } }
  // Teppich: drei weiche Töne, ein Filter, der langsam atmet
  function teppich(ja) {
    if (!ja) { if (bett) { const b = bett; bett = null; b.g.gain.cancelScheduledValues(c.currentTime); b.g.gain.setTargetAtTime(0, c.currentTime, .5); setTimeout(() => b.S.forEach((s) => s.stop()), 3000); } return; }
    if (bett || !erlaubt()) return; try { if (!bereit()) return; const g = c.createGain(), f = c.createBiquadFilter(), l = c.createOscillator(), lg = c.createGain(), S = [l]; f.type = 'lowpass'; f.frequency.value = 520; l.frequency.value = .07; lg.gain.value = 260; l.connect(lg); lg.connect(f.frequency); l.start(); for (const [h, d, v] of [[-12, -3, .5], [-12, 4, .5], [-5, 2, .34], [3, -2, .22], [10, 3, .14]]) { const s = c.createOscillator(), q = c.createGain(); s.type = 'sawtooth'; s.frequency.value = hz(grund + h); s.detune.value = d * 2; q.gain.value = v; s.connect(q); q.connect(f); s.start(); S.push(s); } f.connect(g); g.connect(aus); g.connect(hall); g.gain.value = 0; g.gain.setTargetAtTime(.02, c.currentTime, 1.2); bett = { g, S }; } catch (e) { bett = null; }
  }
  window.Klang = { spiele, teppich, welt: (w) => { grund = TONART[w] || 0; }, schalten: (j) => { an = j; if (!j) teppich(false); }, leiser: (j) => { if (bett) bett.g.gain.setTargetAtTime(j ? .009 : .02, c.currentTime, .3); }, an: () => erlaubt() };
  document.addEventListener('visibilitychange', () => { if (document.hidden) teppich(false); });
})();
