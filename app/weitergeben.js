/* Weitergeben: als Link, der sich beim Freund von selbst zeichnet, und als Clip.
   Im Link steckt die ganze Antwort hinter dem #. Dieser Teil der Adresse wird nie an einen Server geschickt. */
(() => {
  'use strict';
  const b64 = (u) => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  const un64 = (t) => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
  const strom = async (u, S) => new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(S)).arrayBuffer());
  const ADRESSE = window.FORMEN_ORT || '';   // ohne eigene Seite dafür bietet die App keinen Link an

  async function packen(a) {
    const d = { f: a.frage.slice(0, 200), w: a.welt, z: a.plan.map(([, q]) => q), m: a.mehr ? { text: (a.mehr.text || '').slice(0, 700), ...(a.mehr.quelle ? { quelle: a.mehr.quelle } : {}), ...(a.mehr.herkunft ? { herkunft: a.mehr.herkunft } : {}) } : undefined };
    return ADRESSE + '#' + b64(await strom(new TextEncoder().encode(JSON.stringify(d)), new CompressionStream('deflate-raw')));
  }
  // Was aus einem Link kommt, ist fremd: Es läuft durch dieselbe Prüfung wie eine Antwort von Claude.
  async function auspacken(text) {
    if (text.length > 60000) return null; const D = new DecompressionStream('deflate-raw'), l = new Blob([un64(text)]).stream().pipeThrough(D).getReader(), T = []; let n = 0; for (;;) { const { value, done } = await l.read(); if (done) break; n += value.length; if (n > 400000) return null; T.push(value); }
    const d = JSON.parse(await new Blob(T).text()), st = {}, plan = []; for (const z of Array.isArray(d.z) ? d.z.slice(0, 90) : []) { const p = window.KI.pruefen(JSON.stringify(z), st); if (p && !p.rechnung) { if (p.kopf) delete p.welt; plan.push([p.kopf ? 250 : 260, p]); } } if (!st.kopf) return null;
    window.KI.pruefen(JSON.stringify({ mehr: d.m || {} }), st); const welt = window.WELTEN[d.w] ? d.w : 'galaxie'; return { id: 'l:1', frage: String(d.f || '').replace(/\s+/g, ' ').slice(0, 200) || 'Eine Frage', welt, worte: [], plan, mehr: st.mehr || { text: '' } };
  }

  // ---------- Clip ----------
  // Kleinster MP4-Schreiber: eine H.264-Spur, gleichmäßige Bilddauer
  function mp4(B, H, fps, avcC, bilder, raum) {
    const u32 = (...v) => v.flatMap((x) => [x >>> 24 & 255, x >>> 16 & 255, x >>> 8 & 255, x & 255]), u16 = (...v) => v.flatMap((x) => [x >>> 8 & 255, x & 255]), txt = (s) => [...s].map((c) => c.charCodeAt(0));
    const teil = (t, ...i) => { const L = i.map((x) => (x instanceof Uint8Array ? x : Uint8Array.from(x))), n = 8 + L.reduce((s, x) => s + x.length, 0), o = new Uint8Array(n); o.set(u32(n)); o.set(txt(t), 4); let p = 8; for (const x of L) { o.set(x, p); p += x.length; } return o; };
    const n = bilder.length, zeit = fps * 1000, takt = 1000, dauer = n * takt, M = u32(0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000), ftyp = teil('ftyp', txt('isom'), u32(512), txt('isomiso2avc1mp41'));
    const c = raum || {}, nr = [{ bt709: 1, bt470bg: 5, smpte170m: 6 }[c.primaries], { bt709: 1, smpte170m: 6, 'iec61966-2-1': 13 }[c.transfer], { bt709: 1, bt470bg: 5, smpte170m: 6 }[c.matrix]], farbraum = nr.every(Boolean) ? [teil('colr', txt('nclx'), u16(...nr), [c.fullRange ? 128 : 0])] : [];
    const bau = (ab) => teil('moov', teil('mvhd', u32(0, 0, 0, zeit, dauer, 0x10000), u16(0x100, 0), u32(0, 0), M, u32(0, 0, 0, 0, 0, 0, 2)), teil('trak', teil('tkhd', u32(3, 0, 0, 1, 0, dauer, 0, 0), u16(0, 0, 0, 0), M, u16(B, 0, H, 0)), teil('mdia', teil('mdhd', u32(0, 0, 0, zeit, dauer), u16(0x55c4, 0)), teil('hdlr', u32(0, 0), txt('vide'), u32(0, 0, 0), txt('Bild'), [0]),
      teil('minf', teil('vmhd', u32(1), u16(0, 0, 0, 0)), teil('dinf', teil('dref', u32(0, 1), teil('url ', u32(1)))), teil('stbl', teil('stsd', u32(0, 1), teil('avc1', [0, 0, 0, 0, 0, 0], u16(1, 0, 0), u32(0, 0, 0), u16(B, H), u32(0x480000, 0x480000, 0), u16(1), new Uint8Array(32), u16(24, 0xffff), teil('avcC', avcC), ...farbraum)),
        teil('stts', u32(0, 1, n, takt)), teil('stss', u32(0), u32(bilder.filter((b) => b.key).length, ...bilder.map((b, i) => (b.key ? i + 1 : 0)).filter(Boolean))), teil('stsc', u32(0, 1, 1, n, 1)), teil('stsz', u32(0, 0, n, ...bilder.map((b) => b.d.length))), teil('stco', u32(0, 1, ab)))))));
    const kopf = bau(0).length + ftyp.length + 8, g = bilder.reduce((s, b) => s + b.d.length, 0); return new Blob([ftyp, bau(kopf), Uint8Array.from([...u32(g + 8), ...txt('mdat')]), ...bilder.map((b) => b.d)], { type: 'video/mp4' });
  }
  const pauseBisher = { kopf: 600, satz: 100, vorlage: 1500, koerper: 130, strom: 100, marke: 100, punkt: 190, balken: 260, kugel: 260, zeile: 320, knoten: 260, kante: 320, strecke: 200, vieleck: 300, winkel: 160, kurve: 500, formel: 520 };

  /* Zeichnet die Antwort auf einer zweiten, unsichtbaren Leinwand Bild für Bild neu. Die Uhr steht dabei still,
     deshalb ruckelt der Clip auch dann nicht, wenn das Handy langsam rechnet. */
  async function clip(a, melden, abbruch = () => false) {
    // Manche Grafik-Encoder verschlucken sich. Dann folgt ein zweiter Versuch mit dem Software-Encoder in kleinerer Größe.
    try { return await drehen(a, melden, abbruch, false); } catch (e) { if (e.message === 'abbruch' || !/stau|encod|codec/i.test(e.message + e.name)) throw e; return drehen(a, melden, abbruch, true); }
  }
  async function drehen(a, melden, abbruch, weich) {
    if (!window.VideoEncoder) throw new Error('VideoEncoder'); const FPS = 30; let B = 1080, H = 1920, cfg = null;
    for (const [b, h, codec] of [[1080, 1920, 'avc1.640028'], [1080, 1920, 'avc1.4d0028'], [720, 1280, 'avc1.64001f'], [720, 1280, 'avc1.42001f']].slice(weich ? 2 : 0)) { const c = { ...(weich ? { hardwareAcceleration: 'prefer-software' } : {}), codec, width: b, height: h, bitrate: b > 900 ? 11e6 : 6e6, framerate: FPS, avc: { format: 'avc' } }; try { if ((await VideoEncoder.isConfigSupported(c)).supported) { cfg = c; B = b; H = h; break; } } catch (e) { /* nächstes */ } } if (!cfg) throw new Error('H.264');
    const W = 432, h0 = 768, dpr = B / W, c = document.createElement('canvas'), aus = document.createElement('canvas'); aus.width = B; aus.height = H; const g = aus.getContext('2d', { alpha: false }), s = new window.Schwarm(c, 60000, { fest: [W, h0, dpr], ohneSchatten: !window.APP.s.schatten }), z = new window.Zeichner(s); s.stufe = window.APP.s.stufe > 1 ? 1 : 0;
    const bilder = []; let avcC = null, raum = null, fehler = null; const enc = new VideoEncoder({ output: (k, m) => { if (m && m.decoderConfig && m.decoderConfig.colorSpace) raum = m.decoderConfig.colorSpace; if (m && m.decoderConfig && m.decoderConfig.description) avcC = new Uint8Array(m.decoderConfig.description.slice ? m.decoderConfig.description.slice(0) : m.decoderConfig.description); const d = new Uint8Array(k.byteLength); k.copyTo(d); bilder.push({ d, key: k.type === 'key' }); }, error: (e) => { fehler = e; } }); enc.configure(cfg);
    try {
      const saetze = []; let nun = 0; z.beiStufe = (n, q) => { saetze.length = 0; if (q.info) saetze.push([q.info, nun]); }; z.weltSetzen(a.welt); z.feld = { x: 24, y: 78, b: W - 48, h: h0 - 78 - 206 }; s.mitte = [W / 2, 78 + z.feld.h / 2]; s.ruhe = s.ruheZiel = .8;
      for (const [, q] of a.plan) { if (q.vorlage) await window.Formen.laden(q.vorlage.id); if (q.kopf && q.kopf.form) await window.Formen.laden(q.kopf.form); if (q.kopf && q.kopf.stufen && q.kopf.art === 'reise') for (const e of q.kopf.stufen) await window.Formen.laden(e.form); } const f0 = window.Formen.raten(a.frage); if (f0) await window.Formen.laden(f0);
      z.denken(a.frage); const L = a.plan.map(([, q]) => q), zeiten = []; let t = 2.2; const ganz = L.reduce((x, q) => x + (pauseBisher[Object.keys(q)[0]] || 200), 0) / 1000, eng = Math.min(1, 5.2 / ganz); for (const q of L) { zeiten.push(t); t += (pauseBisher[Object.keys(q)[0]] || 200) / 1000 * eng; }
      const fertig = t + .8, dreh = z.k && 0, ende = fertig + (L[0].kopf && L[0].kopf.art === 'modell' ? 6.2 : L[0].kopf && L[0].kopf.art === 'reise' ? 2 + L[0].kopf.stufen.length * 1.7 : L[0].kopf && (L[0].kopf.art === 'menge' || L[0].kopf.regler) ? 8 : 3.6), N = Math.round(ende * FPS); let i = 0, gepasst = false, yaw0 = 0; void dreh;
      const grund = z.w.grund, licht = g.createRadialGradient(B / 2, H * .38, 0, B / 2, H * .38, B * .95); licht.addColorStop(0, 'rgba(255,255,255,.085)'); licht.addColorStop(1, 'rgba(255,255,255,0)');
      for (let n = 0; n < 24; n++) s.bild(1 / FPS);   // das erste Bild soll nicht leer sein
      for (let n = 0; n < N; n++) {
        if (abbruch()) throw new Error('abbruch'); if (fehler) throw fehler; const jetzt = nun = n / FPS;
        while (i < L.length && zeiten[i] <= jetzt) { const q = L[i++]; if (q.satz) saetze.push([q.satz, jetzt]); else z.zeile(q); if (q.kopf) s.ruheZiel = .5; }
        if (!gepasst && jetzt >= fertig - .5) { gepasst = true; if (s.fest) z.einpassen(); z.fertig(); s.ruheZiel = .12; yaw0 = jetzt; }
        if (gepasst && z.art === 'modell') { const u = Math.min(1, (jetzt - yaw0) / (ende - yaw0 - .5)); s.drehX = (u * u * (3 - 2 * u)) * Math.PI * 2; s.wiegen *= .95; }
        if (gepasst && z.reise) { const q = Math.max(0, jetzt - fertig) / 1.7, i = Math.floor(q), r = Math.max(0, (q - i - .55) / .45); z.reiseZiel(i + r * r * (3 - 2 * r)); }
        if (gepasst && z.menge) z.mengeZiel(Math.max(0, Math.min(1, (jetzt - fertig) / 6)));
        if (gepasst && z.R && z.R.length) { const r = z.R[0], u = Math.max(0, jetzt - fertig) / 7; z.reglerSetzen(r.id, r.start + (r.bis - r.start) * Math.max(0, Math.sin(u * Math.PI * 2)) - (r.start - r.von) * Math.max(0, -Math.sin(u * Math.PI * 2))); }
        z.reglerTakt(1 / FPS); s.bild(1 / FPS); if (z.labels && z.labels.length && n % 5 === 0) z.labelsPruefen();
        g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = grund; g.fillRect(0, 0, B, H); g.fillStyle = licht; g.fillRect(0, 0, B, H); g.drawImage(c, 0, 0, B, H); g.scale(dpr, dpr);
        let y = h0 - 172; g.textBaseline = 'alphabetic'; g.textAlign = 'left'; for (const [satz, ab] of saetze) { g.font = '400 18px Overpass'; g.globalAlpha = Math.min(1, (jetzt - ab) * 2); g.fillStyle = z.w.tinte; for (const q of z.umbrechen(satz, 18, 400, W - 48)) { if (y < h0 - 62) g.fillText(q, 24, y); y += 24; } }
        g.globalAlpha = .85; g.fillStyle = z.w.leise; g.font = '800 15px Overpass'; g.fillText('BitDraw', 24, h0 - 26); const von = window.formCredit(z.formen); if (von) { g.font = '400 11px Overpass'; g.textAlign = 'right'; g.fillText(z.umbrechen(von, 11, 400, W - 170)[0], W - 24, h0 - 26); }
        const v = new VideoFrame(aus, { timestamp: Math.round(n * 1e6 / FPS), duration: Math.round(1e6 / FPS) }); enc.encode(v, { keyFrame: n % 60 === 0 }); v.close(); if (n % 4 === 0) { melden((n + 1) / N); await new Promise((r) => setTimeout(r)); } const seit = performance.now(), war = bilder.length; while (enc.encodeQueueSize > 4 && !fehler && enc.state === 'configured') { if (bilder.length === war && performance.now() - seit > 3000) throw new Error('stau'); await new Promise((r) => setTimeout(r, 4)); }
      }
      await Promise.race([enc.flush(), new Promise((_, n) => setTimeout(() => n(new Error('stau')), 8000))]); if (fehler) throw fehler; if (!avcC) throw new Error('avcC'); return mp4(B, H, FPS, avcC, bilder, raum);
    } finally { try { enc.close(); } catch (e) { /* schon zu */ } const x = s.gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); }
  }
  window.formCredit = (ids) => { const v = [...new Set((ids || []).map((id) => { const f = window.Formen.K[id].q; return f[1] === 'CC BY 4.0' ? f[0].replace(/^.* von /, '').replace(/^BodyParts3D.*/, 'BodyParts3D/DBCLS') : ''; }).filter(Boolean))]; return v.length ? '3D-Form: ' + v.join(', ') + ', CC BY 4.0' : ''; };

  // ---------- Als Text: alles, was man in eine Nachricht kopieren will ----------
  const klar = (a) => a.plan.map(([, q]) => q.schritt || q.formel).filter((q) => q && q.klar && q.klar.trim()).map((q) => (q.name ? q.name + ': ' : '') + q.klar.trim());
  const werteVon = (a) => ((a.mehr || {}).werte || a.plan.map(([, q]) => q.balken || q.kugel || q.punkt).filter((q) => q && !q.f && (q.gross || q.anzeige)).map((q) => [q.name || (q.x !== undefined ? String(q.x) : ''), q.gross || q.anzeige])).filter((q) => q[0] && q[1]);
  const abbinder = (a) => (a.id.startsWith('k:') || a.id.startsWith('l:') ? 'Gezeichnet und geschrieben von einer KI mit BitDraw, kann Fehler enthalten.' : 'Erstellt mit BitDraw.');
  function herkunft(a) { const m = a.mehr || {}; return [(m.annahmen || []).length ? 'Angenommen: ' + m.annahmen.map((q) => `${q.was} ${q.wert}`).join(', ') : '', m.quelle ? `Quelle: ${m.quelle[0]} ${m.quelle[1]}` : m.herkunft === 'geschätzt' ? 'Zahlen geschätzt' : ''].filter(Boolean); }
  function text(a, satz) {
    const K = (a.plan[0] && a.plan[0][1].kopf) || {}, schritte = klar(a), W = werteVon(a), m = a.mehr || {}, L = [a.frage, '', K.titel && K.art !== 'zettel' ? K.titel : '', K.art === 'zettel' ? '' : satz, ...(schritte.length ? ['', ...schritte] : []), ...(W.length ? ['', ...W.map((q) => `${q[0]}: ${q[1]}${q[2] ? ` (${q[2]})` : ''}`)] : []), ...(a.dokument ? ['', a.dokument.titel, a.dokument.inhalt] : m.text ? ['', m.text.trim()] : []), '', ...herkunft(a), abbinder(a)];
    return L.filter((q) => q !== undefined && q !== null).join('\n').replace(/\n{3,}/g, '\n\n').trim();
  }

  // ---------- Als Blatt: helle A4-Seiten, als PDF zum Drucken oder Verschicken ----------
  const base64 = (b) => new Promise((gut, schlecht) => { const l = new FileReader(); l.onload = () => gut(String(l.result).split(',')[1]); l.onerror = schlecht; l.readAsDataURL(b); });
  // Kleinster PDF-Schreiber: jede Seite ist ein JPEG in voller Größe
  async function pdf(S) {
    const T = new TextEncoder(), teile = [], ab = []; let n = 0; const rein = (x) => { const u = typeof x === 'string' ? T.encode(x) : x; teile.push(u); n += u.length; }, obj = (i, f) => { ab[i] = n; rein(`${i} 0 obj\n`); f(); rein('\nendobj\n'); };
    rein('%PDF-1.4\n'); obj(1, () => rein('<</Type/Catalog/Pages 2 0 R>>')); obj(2, () => rein(`<</Type/Pages/Count ${S.length}/Kids[${S.map((_, i) => `${3 + i * 3} 0 R`).join(' ')}]>>`));
    for (let i = 0; i < S.length; i++) { const b = new Uint8Array(await (await new Promise((r) => S[i].toBlob(r, 'image/jpeg', .9))).arrayBuffer()), o = 3 + i * 3, c = 'q 595 0 0 842 0 0 cm /B Do Q'; obj(o, () => rein(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Resources<</XObject<</B ${o + 1} 0 R>>>>/Contents ${o + 2} 0 R>>`)); obj(o + 1, () => { rein(`<</Type/XObject/Subtype/Image/Width ${S[i].width}/Height ${S[i].height}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${b.length}>>\nstream\n`); rein(b); rein('\nendstream'); }); obj(o + 2, () => rein(`<</Length ${c.length}>>\nstream\n${c}\nendstream`)); }
    const x = n, z = ab.length; rein(`xref\n0 ${z}\n0000000000 65535 f \n${ab.slice(1).map((v) => String(v).padStart(10, '0') + ' 00000 n \n').join('')}trailer<</Size ${z}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`); return new Blob(teile, { type: 'application/pdf' });
  }
  /* bild: Leinwand mit der fertigen Zeichnung, o.ende: bis zu dieser Zeile reicht das Bild, o.punkte: [[Name, Erklärung]], o.zettel: Rechenzettel als Leinwand */
  async function merkblatt(a, satz, bild, o) {
    const B = 1240, H = 1754, R = 96, S = [], K = (a.plan[0] && a.plan[0][1].kopf) || {}, m = a.mehr || {}; let c, g, y;
    const seite = () => { c = document.createElement('canvas'); c.width = B; c.height = H; g = c.getContext('2d', { alpha: false }); g.fillStyle = '#fff'; g.fillRect(0, 0, B, H); g.textBaseline = 'alphabetic'; S.push(c); y = R + 30; }, platz = (h) => { if (y + h > H - R - 30) seite(); };
    const zeilen = (t, px, gew, breit) => { g.font = `${gew} ${px}px Overpass, sans-serif`; const L = []; for (const abs of String(t).split('\n')) { let z = ''; for (const w of abs.split(/\s+/)) { const n = z ? z + ' ' + w : w; if (z && g.measureText(n).width > breit) { L.push(z); z = w; } else z = n; } L.push(z); } return L; };
    const schreib = (t, px, gew = 400, farbe = '#15182e', x = R, nach = 18) => { for (const z of zeilen(t, px, gew, B - R - x)) { platz(px * 1.4); g.font = `${gew} ${px}px Overpass, sans-serif`; g.fillStyle = farbe; g.fillText(z, x, y + px * .9); y += px * 1.4; } y += nach; };
    seite(); schreib(a.frage, 32, 400, '#5b6486', R, 8); schreib(K.titel || a.frage, 58, 800, '#15182e', R, 22);
    const q = o.zettel || bild, h0 = o.zettel ? q.height : Math.min(q.height, o.ende), oben = o.zettel ? 0 : Math.min(h0 * .4, (o.titelBis || 0)), hq = h0 - oben, b = Math.min(B - 2 * R, (o.zettel ? 1050 : 760) * q.width / hq), h = b * hq / q.width; platz(h + 20); g.save(); g.beginPath(); g.roundRect((B - b) / 2, y, b, h, 26); g.clip(); g.drawImage(q, 0, oben, q.width, hq, (B - b) / 2, y, b, h); g.restore(); if (o.zettel) { g.strokeStyle = '#d5d9e8'; g.lineWidth = 2; g.beginPath(); g.roundRect((B - b) / 2, y, b, h, 26); g.stroke(); } y += h + 40;
    if (satz && !o.zettel) schreib(satz, 38, 400, '#15182e', R, 26);
    const W = werteVon(a), P = a.dokument && !a.dokument.code ? [] : o.punkte || [];
    if (a.dokument) { schreib(a.dokument.titel, 40, 800, '#15182e', R, 10); schreib(a.dokument.inhalt, a.dokument.code ? 26 : 32); }
    else if (W.length) { schreib(m.kopf || 'Die Zahlen', 34, 800, '#15182e', R, 6); for (const w of W.slice(0, 14)) { platz(54); g.font = '400 31px Overpass, sans-serif'; g.fillStyle = '#15182e'; g.fillText(zeilen(w[0], 31, 400, 620)[0], R, y + 32); g.font = '800 31px Overpass, sans-serif'; g.textAlign = 'right'; g.fillText(w[1], B - R, y + 32); g.textAlign = 'left'; y += 46; g.fillStyle = '#d5d9e8'; g.fillRect(R, y, B - 2 * R, 2); y += 6; } y += 22; }
    else if (P.length && !o.zettel) { const da = new Set(); for (const [n, i] of P) { if (da.has(i) || da.size >= 6) continue; da.add(i); schreib(`${n.replace(/^\d{1,2}[.):]?\s+/, '')}: ${i}`, 31, 400, '#15182e', R, 8); } y += 14; }
    if (m.text && m.text.trim() && !a.dokument) schreib(m.text.trim(), 30, 400, '#333a58');
    const formen = window.formCredit ? window.formCredit([...new Set(a.plan.map(([, e]) => e.vorlage && e.vorlage.id).filter(Boolean))]) : ''; for (const t of [...herkunft(a), abbinder(a), formen].filter(Boolean)) schreib(t, 23, 400, '#5b6486', R, 2);
    return pdf(S);
  }
  window.Weiter = { packen, auspacken, clip, text, merkblatt, base64 };
})();
