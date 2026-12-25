(() => {
  'use strict';
  const $ = (q) => document.querySelector(q), body = document.body;
  const warte = (ms) => new Promise((r) => setTimeout(r, ms));
  const ruhig = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Jeden Tag eine andere Reihenfolge, aber den ganzen Tag dieselbe. Beim allerersten Mal beginnt es mit dem Sonnensystem.
  function mischen(L) {
    let q = Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5), erst = true; try { erst = !localStorage.getItem('verlauf2'); } catch (e) { /* Speicher gesperrt */ } if (document.documentElement.dataset.schau !== undefined || new URLSearchParams(location.search).has('reihe')) return L; const r = () => { q = (q * 1103515245 + 12345) % 2147483648; return q / 2147483648; }; for (let i = 0; i < 5; i++) r();
    const M = L.slice(); for (let i = M.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [M[i], M[j]] = [M[j], M[i]]; } const neu = L.find((a) => a.id === 'reise'); let kennt = false; try { kennt = !!localStorage.getItem('reise-kennt'); } catch (e) { /* Speicher gesperrt */ } const blatt1 = M.find((a) => a.id === 'zettel'); return erst && !kennt && neu ? [neu, ...(blatt1 ? [blatt1] : []), ...M.filter((a) => a !== neu && a !== blatt1)] : erst ? [L[0], ...M.filter((a) => a !== L[0])] : M;   // nur beim allerersten Mal steht die große Reise vorn, danach beginnt jeder Tag mit einem anderen Bild
  }
  const A = window.ANTWORTEN, start = mischen(A.filter((a) => !a.folge)), feld = $('#feld'), H = window.Huelle;
  let lauf = 0, aktuell = null, idx = 0, takt, s;
  const getippt = {};
  // Wächter: Vor dem ersten Bild mit Schatten steht hier „versuch“, nach drei flüssigen Sekunden „gut“. Hängt das Handy dazwischen, startet die App beim nächsten Mal ohne.
  function merker(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function halte(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* Speicher gesperrt */ } }
  try { s = new Schwarm($('#schwarm'), (navigator.deviceMemory || 8) < 6 ? 48000 : 92000, { ohneSchatten: merker('schatten') === 'versuch' || merker('schatten') === 'aus' }); if (merker('schatten') === 'versuch') halte('schatten', 'aus'); }
  catch (e) { body.textContent = 'Dieses Gerät kann die Grafiken nicht zeichnen (WebGL 2 fehlt).'; return; }
  s.beiOhne = () => halte('schatten', 'aus');
  // Derselbe Wächter für Leuchten und Lichtschweife: Stürzt die App in den ersten Sekunden damit ab, startet sie beim nächsten Mal ohne
  if (merker('kino') === 'versuch') halte('kino', 'aus'); if (merker('kino') === 'aus') s.kino = null; else if (s.kino && merker('kino') !== 'gut') { halte('kino', 'versuch'); setTimeout(() => halte('kino', 'gut'), 6000); addEventListener('pagehide', () => { if (merker('kino') === 'versuch') halte('kino', ''); }); }
  const z = new Zeichner(s); Zeichner.hell = !!KI.profil.papier; Klang.schalten(KI.profil.ton !== false); { const V = H && H.version ? String(H.version()) : ''; if (merker('stufe-fuer') !== V) { halte('stufe-fuer', V); halte('stufe', 0); } } s.stufe = Math.min(2, +merker('stufe') || 0);   // jede Version darf neu zeigen, was das Handy kann

  const zustand = (n) => { body.dataset.zustand = n; $('#los').setAttribute('aria-label', n === 'denkt' ? 'Abbrechen' : 'Frage stellen'); };
  const oben = (e) => { let y = 0; const r = $('#rahmen'); for (; e && e !== r; e = e.offsetParent) y += e.offsetTop; return y; };   // ohne laufende Verschiebungen
  const finde = (id) => A.find((a) => a.id === id) || (id && id.startsWith('f:') ? alsZettel(window.rechenPlan(id.slice(2))) : id && id.startsWith('k:') ? kiAntworten().find((a) => a.id === id) : null);
  // Gleichungen werden zum Rechenzettel, außer jemand will ausdrücklich den Graphen
  function alsZettel(p) { return p && !/graph|zeichn|plot|funktion|kurve/i.test(p.frage) && Zettel.ausPlan(p) || p; }
  function kiAntworten() { try { return JSON.parse(localStorage.getItem('ki-antworten')) || []; } catch (e) { return []; } }
  function el(t, o = {}, ...k) { const e = Object.assign(document.createElement(t), o); e.append(...k); return e; }
  const farben = { von: null, jetzt: null, ziel: null, t: 1 }, rgbZ = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  function farbTakt(dt) {   // weicher Wechsel der vier Seitenfarben in 1,1 Sekunden
    if (!farben.ziel || (farben.t >= 1 && farben.jetzt === farben.ziel)) return; farben.t = Math.min(1, farben.t + dt / 1.1); const t = farben.t * farben.t * (3 - 2 * farben.t);
    farben.jetzt = farben.t >= 1 ? farben.ziel : Object.fromEntries(Object.keys(farben.ziel).map((k) => [k, farben.ziel[k].map((v, i) => farben.von[k][i] + (v - farben.von[k][i]) * t)]));
    for (const k in farben.jetzt) body.style.setProperty('--' + k, `rgb(${farben.jetzt[k].map(Math.round).join(' ')})`);
  }
  function welt(name) {
    const w = z.weltSetzen(name);
    farben.ziel = Object.fromEntries(['grund', 'tinte', 'leise', 'flaeche'].map((k) => [k, rgbZ(w[k])])); farben.von = farben.jetzt; farben.t = farben.von && !ruhig() ? 0 : 1; farbTakt(0);
    body.style.setProperty('--akzent', w.farben[w.form === 2 ? 1 : 0]);
    $('meta[name=theme-color]').content = w.grund;
    const hell = [1, 3, 5].reduce((q, i) => q + parseInt(w.grund.slice(i, i + 2), 16), 0) > 380;
    document.documentElement.style.colorScheme = hell ? 'light' : 'dark'; if (H) H.farbe(w.grund, hell);
  }

  // ---------- Infokarte: liegt über dem Text, nie über der Zeichnung ----------
  function lupeZu() { $('#lupe').classList.remove('an'); $('#zeiger').style.opacity = 0; s.fokus = 0; s.scharfZiel = 0; }
  let schwenk = null;   // die Schärfe wandert weich von Teil zu Teil
  function lupe(t, X, Y = 0) {
    const g = t.werte ? { info: t.info, ...t.werte(X) } : t, l = $('#lupe'), [n, w, i] = l.children, p = $('#zeiger');
    s.fokus = t.kurve ? 0 : t.id; getippt[z.art] = true; const o3 = s.fest && z.art === 'modell' && z.scharfOrt(t, X, Y); if (o3) { if (s.scharfMix < .05) s.scharf = o3; else schwenk = o3; s.scharfZiel = 1; s.welle(o3); } else s.scharfZiel = 0;
    n.textContent = g.name === g.wert ? '' : g.name; w.textContent = g.wert; i.textContent = g.info || '';
    w.style.fontSize = g.wert.length > 17 ? '24px' : '';
    l.style.top = Math.min(oben($('#antwort')) - 6, oben($('#eingabe')) - l.offsetHeight - 6) + 'px'; l.classList.add('an');
    p.style.opacity = g.ort ? 1 : 0; if (g.ort) p.style.transform = `translate(${s.mitte[0] + g.ort[0]}px,${s.mitte[1] + g.ort[1]}px)`;
  }

  $('#lupe').onclick = lupeZu;

  // ---------- Start ----------
  // Wer wiederkommt, sieht die letzte Antwort sofort und muss sie nicht suchen
  let zuletztId = '';
  function zuletztZeigen() {
    const k = $('#zuletzt'), L = gemerkt(), e = L.find((q) => q.id.startsWith('k:') || q.id.startsWith('f:')) || L[0], a = e && finde(e.id); $('#wasist').hidden = !!L.length; k.hidden = !a; if (!a || (zuletztId === e.id + !!e.bild)) return; zuletztId = e.id + !!e.bild;
    k.querySelector('b').textContent = a.frage; const i = k.querySelector('img'); i.hidden = !e.bild; if (e.bild) i.src = e.bild; k.onclick = () => fragen(a, { sofort: true, schnell: true });
  }
  function zeige(i) {
    Zettel.weg(); Zeichner.hell = !!KI.profil.papier; idx = (i + start.length) % start.length;
    const a = start[idx], b = a.bild;
    lupeZu(); welt(a.welt); z.leeren(); s.ruheZiel = 1;
    $('h1').textContent = a.zeile || a.frage; $('#vorschlag span').textContent = a.zeile ? a.frage : 'Zeig es mir';
    $('#punkte').textContent = `${idx + 1} von ${start.length}`; zuletztZeigen();
    const h = oben($('#start')) - 50;
    s.versetzen(s.W / 2, 44 + h / 2);
    z.mass = Math.min(s.W * .44 / (b.breit || 1), h / 2 / (b.hoch || 1) * .94);
    s.kipp = b.kipp || 0; s.wiegen = b.wiegen || 0; s.pulsAn = !!b.puls;
    if (b.wie) { const q = A.find((e) => e.id === b.wie).bild; z.mass = Math.min(s.W * .44 / (q.breit || 1), h / 2 / (q.hoch || 1) * .94); s.kipp = q.kipp || 0; s.wiegen = q.wiegen || 0; if (q.malen) q.malen(z); }
    else if (b.form) Formen.laden(b.form).then((f) => { if (!f && start[idx] === a && body.dataset.zustand === 'start') z.zahlenfeld(); if (f && start[idx] === a && body.dataset.zustand === 'start') { z.r = s.W / 2 - 14; z.l = -z.r; z.o = -h / 2; z.u = h / 2; z.k = { breit: 1, hoch: .8, ki: true }; z.art = 'modell'; s.saum = 0; s.wiegen = .5; z.festAnfang(); z.vorlage({ id: b.form, beschriften: false }); z.einpassen(); z.zoomZiel *= .84; } });
    else if (b.schale) z.schale(); else if (b.punkte) z.zahlenfeld();
    else if (b.malen) b.malen(z); else b.koerper.forEach((k) => z.koerper({ ...k, name: undefined }));
  }
  function takten() {
    clearInterval(takt); if (ruhig()) return;
    takt = setInterval(() => {
      if (body.dataset.zustand === 'start' && !document.hidden && document.activeElement !== feld && !feld.value && $('#blatt').hidden) zeige(idx + 1);
    }, 10000);
  }
  function blaettern(d) { zeige(idx + d); takten(); }
  function heim() { nachbild(null); retten(); lauf++; KI.abbrechen(); laeuft(false); neuGroesse(); $('.reihe').style.visibility = ''; aktuell = null; blattZu(); zustand('start'); zeige(idx); takten(); }

  // ---------- Antwort ----------
  // Dieselbe Antwort noch einmal zeichnen (anderer Look, andere Größe), ohne dass etwas verloren geht: Regler, Ebene, Zoom und Bildprüfung bleiben, wo sie waren
  let stand = null, prueft = null, neuOptik = false;
  async function neuZeichnen(mitPruefung, bildMerken) {
    const a = aktuell; if (!a) { zeige(idx); return; }
    if (!stand || stand.a !== a) { const e = $('#regler input'); stand = { a, W: z.W && z.R ? { ...z.W } : null, reise: z.reise ? Math.max(0, z.reise.k) : null, menge: z.menge && e ? +e.value : null, zettel: Zettel.stand(), pruefen: false }; }
    stand.pruefen = stand.pruefen || !!mitPruefung || prueft === a; const st = stand, p = fragen(a, { merken: false, sofort: true, leise: true }), ich = lauf; await p; if (ich !== lauf) return; stand = null; const E = document.querySelectorAll('#regler input');
    if (st.W && z.R) z.R.forEach((r, i) => { if (E[i] && st.W[r.id] !== undefined && st.W[r.id] !== r.start) { cancelAnimationFrame(vorfuehrung); delete E[i].dataset.zeigt; E[i].value = st.W[r.id]; E[i].oninput(); } });
    if (st.reise && z.reise) { z.reiseSpringen(st.reise); if (z.beiRollen) z.beiRollen(st.reise); } if (st.menge && z.menge && E[0]) { E[0].value = st.menge; E[0].oninput(); }
    if (st.zettel && st.zettel.i >= 0 && (st.zettel.pause || st.zettel.i < st.zettel.fertig - 1)) Zettel.springen(Math.min(st.zettel.i, Math.max(0, st.zettel.fertig - 1))); if (st.zettel) zettelStand();
    if (st.pruefen && a.roh) nachpruefen(a, ich); if (bildMerken) { const ab = s.zeit; while (ich === lauf && s.zeit < ab + 3.5) await warte(300); if (ich === lauf) speichern(a); }
  }
  // Passt der Text nicht in seine Zeilen, wird er etwas kleiner, statt in die Knöpfe zu laufen
  function satzPasst() { const q = $('#satz'); q.style.fontSize = ''; for (let px = parseFloat(getComputedStyle(q).fontSize) - .5; px >= 13 && q.scrollHeight > q.clientHeight + 2; px -= .5) q.style.fontSize = px + 'px'; }

  // ---------- Worauf beruht das? Eine feste Zeile unter dem Bild: Annahmen, Quelle oder ehrlich „geschätzt“ ----------
  function herkunftText(a) {
    const m = a.mehr || {}, A = m.annahmen || []; if (A.length) return 'Angenommen: ' + (/^([\d<>~−-]|(mit|ohne|keine?|ja|nein|nicht|etwa)\b)/i.test(A[0].wert) || A[0].wert.length < 5 || /^[a-zäöü]/.test(A[0].wert) ? `${A[0].was} ${A[0].wert}` : A[0].wert) + (A.length > 1 ? ` +${A.length - 1}` : '');
    return m.quelle ? 'Quelle: ' + m.quelle[0] : m.herkunft === 'geschätzt' ? 'Geschätzt, ohne Quelle' : '';
  }
  function herkunftBlatt() {
    const a = aktuell; if (!a || !a.mehr || !a.id.startsWith('k:')) return; const m = a.mehr, WER = a.von || 'Claude', k = [], abschnitt = (t, ...q) => k.push(el('section', {}, el('h3', { textContent: t }), ...q)), p = (t) => el('p', { textContent: t });
    for (const q of m.annahmen || []) {
      const neu = (w) => stellen(`Rechne oder zeichne es bitte noch einmal mit ${q.was}: ${w}`), i = el('input', { placeholder: 'Anderer Wert', maxLength: 40, enterKeyHint: 'go' }); i.setAttribute('aria-label', `${q.was}, anderer Wert`); const los = () => { if (i.value.trim()) neu(i.value.trim()); }; i.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); los(); } };
      const b = (t, an) => { const e = el('button', { className: 'knopf2', type: 'button', textContent: t, onclick: () => { if (an) blattZu(); else neu(t); } }); e.setAttribute('aria-pressed', !!an); return e; };
      abschnitt(`Angenommen: ${q.was}`, el('div', { className: 'faelle' }, b(q.wert, true), ...(KI.bereit() ? (q.sonst || []).map((w) => b(w)) : [])), ...(KI.bereit() ? [el('div', { className: 'eigener' }, i, el('button', { className: 'knopf2', type: 'button', textContent: 'Nehmen', onclick: los }))] : []));
    }
    if ((m.annahmen || []).length && KI.bereit()) k.push(el('p', { className: 'klein', textContent: 'Ein anderer Wert zählt wie eine neue Frage.' }));
    abschnitt('Woher die Zahlen kommen', m.quelle ? el('p', {}, WER + ' hat nachgesehen bei: ', el('a', { href: m.quelle[1], target: '_blank', rel: 'noopener', textContent: m.quelle[0] })) : p({ 'gerechnet': 'Ausgerechnet aus den Angaben in deiner Frage.', 'geschätzt': `Geschätzt. ${WER} hat dafür nichts nachgeschlagen, also prüfe wichtige Zahlen selbst.`, 'wissen': `Allgemeines Wissen von ${WER}, nicht extra nachgeschlagen.` }[m.herkunft] || `${WER} hat keine Quelle genannt.`));
    if (a.einwand) k.push(el('p', { className: 'klein', textContent: 'Das erste Bild hatte einen Fehler und wurde neu gezeichnet: ' + a.einwand }));
    if (KI.profil.pruefen !== false) abschnitt('Was „Bild geprüft“ heißt', p('Eine zweite KI hat sich das fertige Bild angesehen und nach groben Fehlern gesucht. Sie hat die Zahlen nicht mit Quellen verglichen. Beide können sich irren.'));
    if (!m.quelle && KI.bereit()) k.push(el('button', { className: 'knopf2', type: 'button', onclick: () => stellen('Such bitte nach, ob das stimmt, und nenne die Quelle.') }, 'Nachschlagen lassen', el('small', { textContent: `${KI.wer()} sucht im Netz und nennt die Quelle. Zählt wie eine neue Frage.` })));
    blatt('Worauf das beruht', ...k);
  }
  $('#quelle').onclick = herkunftBlatt; let besser = null; $('#pruef').onclick = () => { if (besser) { const f = besser; besser = null; f(true); } else if ($('#pruef').classList.contains('an')) herkunftBlatt(); };
  let beruehrt = 0; addEventListener('pointerdown', () => { beruehrt = performance.now(); }, true);

  let neuGross = false; const neuGroesse = () => { if (neuGross) { neuGross = false; s.groesse(); } }; const laeuft = (an) => { if (an) body.dataset.laeuft = ''; else delete body.dataset.laeuft; $('#los').setAttribute('aria-label', an ? 'Anhalten' : 'Frage stellen'); };
  const HINWEIS = { modell: 'Zweimal tippen zerlegt es', diagramm: 'Tippen erklärt Schritte', mathe: 'Tippen erklärt Schritte', funktion: 'Zieh über den Graphen', linie: 'Zieh über den Graphen' };
  // Wer weiterfragt oder anhält, bevor alles da ist, behält trotzdem, was schon gezeichnet wurde
  function retten() {
    const a = aktuell; if (!a || !('laeuft' in body.dataset) || a.roh || body.dataset.zustand !== 'antwort' || !a.plan || a.plan.length < 6) return false;
    a.roh = a.plan.map(([, q]) => JSON.stringify(q)).join('\n'); a.mehr = a.mehr || { text: 'Diese Antwort wurde unterbrochen, deshalb fehlt der Rest.' }; speichern(a); return true;
  }
  // Lange Vorschläge werden kleiner gesetzt statt dreizeilig
  const passend = () => { const w = $('#weiter'), g = (px) => w.style.setProperty('font-size', px + 'px', 'important'), hoch = () => w.scrollHeight > Math.min(56, w.clientHeight + 1); w.style.fontSize = ''; for (let px = 15.5; px >= 13.5 && hoch(); px -= .5) g(px); if (hoch() && w.textContent.startsWith('Weiter: ')) w.textContent = w.textContent.slice(8); for (let px = 13; px >= 10.5 && hoch(); px -= .5) g(px); };
  // Wer schnell weitergeht, soll im Verlauf trotzdem ein Bild haben
  { let b0 = 0; new ResizeObserver(() => { const b = $('#weiter').clientWidth; if (b && b !== b0) { b0 = b; passend(); } }).observe($('#weiter')); }   // der Rundgang-Knopf macht ihn schmaler
  let formFehlt = null;   // Antwort, deren 3D-Form ohne Netz nicht kam
  addEventListener('online', () => { if (formFehlt && formFehlt === aktuell && body.dataset.zustand === 'antwort' && !('laeuft' in body.dataset)) neuZeichnen(); });
  const nachbild = (neu) => { if (aktuell && aktuell !== neu && aktuell.imVerlauf && !aktuell.abgebildet && body.dataset.zustand === 'antwort' && !('laeuft' in body.dataset)) speichern(aktuell); };
  async function fragen(a, { merken = true, sofort = false, gleich = false, leise = false, schnell = false } = {}) {   // leise: die App zeichnet von sich aus neu, Getipptes und offene Blätter bleiben · schnell: steht sofort fertig da
    neuOptik = false; nachbild(a); Zettel.weg(); formFehlt = null; Zeichner.hell = !!KI.profil.papier; if (stand && stand.a !== a) stand = null; Rundgang.sofort(); $('#rundgang').hidden = true; Klang.welt(a.welt); pruefText(''); s.blendeZiel = 1; s.blendeTempo = 8;
    const vomStart = body.dataset.zustand === 'start', gerettet = retten(), ich = ++lauf, unterbrochen = !gerettet && 'laeuft' in body.dataset && a.strom; KI.abbrechen(); neuGroesse();
    clearInterval(takt); lupeZu(); if (!leise) { blattZu(); feld.blur(); } besser = null;
    if (body.dataset.zustand === 'start') history.pushState({ a: 1 }, '');
    if (s.schatten && !merker('schatten')) halte('schatten', 'versuch');
    if (a.strom) a.davor = aktuell && (aktuell.roh || !aktuell.id.startsWith('k:')) ? aktuell : aktuell && aktuell.davor;   // dorthin geht es nach dem Anhalten zurück
    aktuell = a; zustand('denkt'); laeuft(!!a.strom); if (a.strom) offenMerken(a); else if (merken && !gemerkt().some((e) => e.id === a.id)) speichern(a, false); const seitFrage = Date.now(), ueblich = Math.max(5, Math.min(40, +localStorage.getItem('dauer') || 14)); document.body.style.setProperty('--dauer', ueblich * 1.3 + 's'); s.ruheZiel = 1;
    const w = naechste(a); $('#weiter').textContent = w ? (finde(a.weiter) ? '' : 'Weiter: ') + w.frage : a.weiterFrage || (a.strom ? '\u00a0' : ''); $('#mehr').hidden = false; $('#mehr').firstChild.textContent = 'Mehr dazu'; $('#dok').hidden = $('#quelle').hidden = true; $('#hinweis').hidden = false; $('#weiter').hidden = false; reglerBauen([]); $('.reihe').style.visibility = 'hidden';
    $('#hinweis').textContent = a.frage; $('#hinweis').style.opacity = 1;
    $('#satz').replaceChildren(el('span', { className: 'laedt', textContent: a.strom ? 'Denkt nach' : 'Wird gezeichnet' }), ...(a.strom ? [el('small', { className: 'rest' })] : []), ...(unterbrochen ? [el('small', { textContent: 'Deine vorige Frage liegt im Verlauf.' })] : a.strom && KI.kosten().fragen < 3 ? [el('small', { textContent: KI.anbieter() === 'chatgpt' ? 'Läuft über dein ChatGPT-Abo. Deine Frage geht direkt an OpenAI.' : 'Deine Frage geht direkt an Claude, sonst an niemanden.' })] : []));
    if (a.strom) { const zaehlen = () => { const q = $('#satz .rest'); if (ich !== lauf || !q) { clearInterval(uhr); return; } const r = Math.round(ueblich * 1.2 - (Date.now() - seitFrage) / 1000); q.textContent = r > 2 ? `Noch etwa ${r} Sekunden` : r > -7 ? 'Gleich geht es los' : 'Dauert diesmal länger als sonst'; }, uhr = setInterval(zaehlen, 1000); zaehlen(); }
    if (a.strom) for (const [s2, t] of [[9, 'Plant die Zeichnung'], [45, 'Ist noch dran']]) setTimeout(() => { const q = $('.laedt'); if (q && ich === lauf && !q.dataset.fest) q.textContent = t; }, s2 * 1000);
    const strom0 = a.strom; if (a.welt) welt(a.welt); await warte(60); if (ich !== lauf) return;
    z.feld = { x: 20, y: 70, b: s.W - 40, h: oben($('#antwort')) - 92 };
    if (body.dataset.zustand === 'denkt' && vomStart && !a.strom && !a.rechnung && !ruhig()) gleich = true;   // Beispiele: Das Startbild selbst verwandelt sich in die Antwort
    if (!sofort && !gleich) { if (a.foto && strom0) { welt('foto'); await z.fotoWolke(a.foto, a.frage); if (ich !== lauf) return; } else z.denken(a.rechnung ? '' : a.frage); if (!a.strom && !gleich) await warte(a.rechnung ? 800 : 1500); }
    if (strom0 && !a.foto) vorschau(a, ich);
    let erster = true; const strom = strom0; delete a.strom; if (strom) a.plan = [];
    const quelle = strom ? KI.fragen(a.frage, a.vorher || [], a, (t) => { const q = $('.laedt'); if (q && ich === lauf) { q.textContent = t; q.dataset.fest = 1; } }, a.foto) : a.plan;
    try { for await (const [ms, zeile] of quelle) {
      if (ich !== lauf) return;
      if (strom) { a.plan.push([ms, zeile]); if (zeile.kopf) welt(a.welt); }
      if (zeile.kopf && zeile.kopf.art === 'zettel') { z.leeren(); z.sog = null; z.art = 'zettel'; z.k = zeile.kopf; $('#satz').textContent = ''; $('#hinweis').textContent = ''; zustand('antwort'); s.ruheZiel = .55; zettelLeiste(ich); Zettel.neu(zeile.kopf, s.W, 64, oben($('#antwort')) - 12, { sofort, bis: stand && stand.a === a && stand.zettel ? stand.zettel.fertig : Infinity, stimme: () => KI.profil.stimme !== false, beiSchritt: (n, q) => zettelSchritt(ich, n, q), beiEnde: () => ich === lauf && zettelStand() }); continue; }
      if (zeile.schritt) { Zettel.schritt(zeile.schritt); zettelStand(); if (!sofort) await warte(5); continue; }
      if (zeile.kopf) { reglerBauen(zeile.kopf.regler || []); if (zeile.kopf.art === 'menge' && zeile.kopf.ki) { mengeRegler(ich); if (zeile.kopf.form) await Formen.laden(zeile.kopf.form); if (ich !== lauf) return; } if (zeile.kopf.art === 'reise') { halte('reise-kennt', 1); reiseRegler(ich, zeile.kopf); await Formen.laden(zeile.kopf.stufen[0].form); if (ich !== lauf) return; (async () => { for (const q of zeile.kopf.stufen) { if (ich !== lauf) return; await Reise.bereiten(q.form); await warte(60); } })(); } z.feld.h = oben($('#antwort')) - 92; }
      if (zeile.satz) { if (erster) $('#satz').textContent = ''; erster = false; const neu = el('span', {}, ...zeile.satz.replace(/(\d) (?=(?:€|%|°C|Cent|km|cm|mm|kg|ct|Uhr)(?![A-Za-zäöü]))/g, '$1\u00a0').split(/([A-Za-zα-ω]_[A-Za-z0-9]{1,4})/).flatMap((t, i) => (i % 2 ? [t[0], el('sub', { textContent: t.slice(2) })] : [t])), ' '), feldS = $('#satz'); feldS.append(neu);
        if (feldS.childElementCount > 1 && feldS.scrollHeight > feldS.clientHeight + 4) { neu.remove(); (a.uebrig = a.uebrig || new Set()).add(zeile.satz); } }   // fünf Zeilen haben Platz, der Rest steht unter „Mehr dazu“
      else { if (zeile.vorlage) { const da = await Formen.laden(zeile.vorlage.id); if (ich !== lauf) return; const ohne = `Die Form „${Formen.K[zeile.vorlage.id].n}“ ließ sich nicht laden, dafür braucht die App kurz Internet.`; if (!da) { formFehlt = a; a.uebrig = new Set(a.uebrig || []).add(ohne); } else if (a.uebrig) { a.uebrig = new Set(a.uebrig); a.uebrig.delete(ohne); } } if (z.sog && !zeile.kopf) { Klang.spiele('sog'); await z.einsaugen(warte); if (ich !== lauf) { s.blendeZiel = 1; return; } } z.zeile(zeile); }
      if (zeile.kopf) { if (strom) try { localStorage.setItem('dauer', (ueblich * .7 + (Date.now() - seitFrage) / 1000 * .3).toFixed(1)); } catch (e) { /* Speicher gesperrt */ } zustand('antwort'); s.ruheZiel = .55; }
      if (!sofort) await warte(z.art === 'mathe' && z.k && z.k.ki && z.k.raum && !zeile.kopf && !zeile.formel && !zeile.satz ? 12 : ms);   // Figuren erscheinen in einem Zug, auf ihre Einzelteile muss niemand warten
    } } catch (e) {
      if (ich !== lauf) return; if (!(e instanceof KI.KiFehler)) { console.error(e); e = new KI.KiFehler('sonst'); }
      const zurueck = () => { if (!feld.value.trim()) { feld.value = a.frage; entwurf(a.frage); } }; zurueck();   // die Frage geht bei Fehlern nicht verloren, und was inzwischen getippt wurde, auch nicht
      laeuft(false); if (a.plan.length < 4) { if (a.davor) fragen(a.davor, { merken: false, sofort: true }); else heim(); zurueck(); } else { s.ruheZiel = .12; a.mehr = a.mehr || { text: 'Die Antwort ist nicht ganz fertig geworden.' }; $('.reihe').style.visibility = ''; $('#weiter').textContent = ''; }
      blatt(e.titel, el('p', { textContent: e.text }), ...(e.aktion === 'nutzung' ? [nutzungKnopf('haupt'), ...(KI.claudeDa() ? [el('button', { className: 'knopf2', onclick: () => { KI.profil.anbieter = 'claude'; KI.merken(); zugangNeu(); stellen(a.frage, a.vorher); } }, 'Mit Claude weiterfragen', el('small', { textContent: 'Nimmt deinen API-Schlüssel, kostet meist 6 bis 18 Cent.' }))] : [])] : e.aktion === 'anmelden' ? [gptKnopf()] : e.profil ? [el('button', { className: 'haupt', textContent: 'Profil öffnen', onclick: () => profilZeigen('', true) })] : [el('button', { className: 'haupt', textContent: 'Nochmal versuchen', onclick: () => stellen(a.frage, a.vorher) }), ...(e.art === 'leer' && !KI.profil.gruendlich ? [el('button', { className: 'knopf2', onclick: () => { KI.profil.gruendlich = true; KI.merken(); zugangNeu(); stellen(a.frage, a.vorher); } }, 'Gründlich versuchen', el('small', { textContent: KI.wer() + ' denkt länger nach. Verbraucht mehr und bleibt eingestellt, bis du links neben dem Feld wieder „Schnell“ wählst.' }))] : [])])); return;
    }
    if (ich !== lauf) return; laeuft(false);
    if (strom && a.rechnung) offenWeg(a.id);
    if (strom && a.rechnung) { fragen(alsZettel(a.rechnung), { merken }); return; }
    a.mehr = a.mehr || { text: 'Du hast die Antwort angehalten. Frag noch einmal, wenn du den Rest sehen willst.' };
    if (strom) $('#weiter').textContent = a.weiterFrage || ''; if (a.graph) $('#weiter').textContent = 'Als Graph zeigen'; else if (a.rechnung && !a.graph && Zettel.ausPlan(a)) $('#weiter').textContent = 'Als Rechenzettel zeigen'; passend();
    $('#mehr').firstChild.textContent = a.mehr.knopf || 'Mehr dazu'; if (a.dokument) { $('#dok').replaceChildren(el('i', { innerHTML: '<svg viewBox="0 0 24 24"><path d="M7 4h7l4 4v12H7zM14 4v4h4M10 12h5M10 15.5h5"/></svg>' }), el('span', { textContent: a.dokument.titel })); $('#dok').hidden = false; $('#weiter').hidden = true; }
    s.ruheZiel = z.w.form === 2 || z.art === 'mathe' ? .03 : .1; if (z.art === 'zettel') Zettel.ende(); if (s.fest) { z.einpassen(); try { z.schilderSichtbar(); } catch (e) { console.warn('Schilder', e); } } z.fertig(); if (!sofort && z.art !== 'zettel') { fuehlen('rast'); Klang.spiele('einschlag'); }
    $('.reihe').style.visibility = ''; passend();
    $('#rundgang').hidden = !Rundgang.moeglich(z) ;
    if (schnell && z.art !== 'zettel') { s.blende = 1; for (let i = 0; i < 16; i++) { z.reglerTakt(.12); s.bild(.12); } }
    if (z.R && z.R.length) reglerZeigen(ich); satzPasst(); if ((z.menge || z.reise) && mengeFahrt && !sofort) mengeFahrt(); if (formFehlt === a) pruefText('Bild braucht\nInternet'); $('#hinweis').textContent = formFehlt === a ? 'Ohne Internet fehlt hier ein Bild' : z.R && z.R.length ? 'Zieh am Regler' : z.menge ? 'Zieh, bis nur einer übrig ist' : z.reise ? 'Zieh dich hinein' : z.art === 'zettel' ? zettelHinweis() : a.hinweis || (z.art === 'modell' && a.plan.filter(([, q]) => q.koerper || q.vorlage && Formen.K[q.vorlage.id]).reduce((n, [, q]) => n + (q.vorlage && Formen.K[q.vorlage.id].t ? Formen.K[q.vorlage.id].t.length : 1), 0) < 3 ? 'Ziehen dreht es' : HINWEIS[z.art]) || 'Tippen zeigt mehr';
    $('#hinweis').style.opacity = getippt[z.art] ? 0 : 1;
    { const h = herkunftText(a); if (h && !a.rechnung && document.documentElement.dataset.schau === undefined) { $('#quelle').replaceChildren(...((a.mehr || {}).annahmen || []).length && KI.bereit() ? [el('span', { textContent: ((q) => { const lang = `${q.was}: ${q.wert}`; return lang.length < 21 ? lang : q.wert.length < 11 && (/^([\d<>~−-]|[a-zäöü])/.test(q.wert) || q.wert.length < 5) ? `Annahme: ${q.wert}` : q.wert + '?'; })(a.mehr.annahmen[0]) }), el('b', { textContent: 'Ändern' })] : [h]); if (z.art !== 'zettel') { $('#quelle').hidden = false; $('#hinweis').hidden = true; } else zettelStand(); }
      // Steht dort schon die Annahme, kommt die Quelle ans Textende, wenn sie noch Platz hat
      const m = a.mehr || {}, S = $('#satz'); if (h && (m.annahmen || []).length && m.quelle && z.art !== 'zettel') { const q = el('a', { className: 'beleg', href: m.quelle[1], target: '_blank', rel: 'noopener', textContent: 'Quelle: ' + m.quelle[0] }); S.append(q); if (S.scrollHeight > S.clientHeight + 4) satzPasst(); if (S.scrollHeight > S.clientHeight + 4) { q.remove(); satzPasst(); } } }
    if (neuGross || neuOptik) { if (neuGross) { neuGross = false; s.groesse(); } if (merken) speichern(a); neuZeichnen(strom && a.roh, merken); return; }
    if (strom && a.roh && !sofort) nachpruefen(a, ich);
    if (merken) { speichern(a, false); const ab = s.zeit; while (ich === lauf && s.zeit < ab + 3.5) await warte(300); if (ich === lauf) speichern(a); }   // Das Vorschaubild wartet, bis die Teilchen wirklich stehen
  }

  function entwurf(t) { setTimeout(() => $('#feld').dispatchEvent(new Event('groesse')), 0); try { if (t) localStorage.setItem('entwurf', t); else localStorage.removeItem('entwurf'); } catch (e) { /* Speicher gesperrt */ } }
  // Das Feld wächst mit, damit man die ganze Frage sieht
  const wachsen = () => { $('#eingabe').classList.remove('lang'); feld.style.height = '44px'; if (feld.value && feld.scrollHeight > 50) $('#eingabe').classList.add('lang'); if (feld.value) feld.style.height = Math.min(116, feld.scrollHeight) + 'px'; }; feld.addEventListener('input', wachsen); feld.addEventListener('groesse', wachsen); feld.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); $('#eingabe').requestSubmit(); } });
  let rate; feld.addEventListener('input', () => { entwurf(feld.value); clearTimeout(rate); rate = setTimeout(() => { const f = Formen.raten(feld.value); if (f) Formen.laden(f); }, 250); });   // schon beim Tippen bereitlegen, was gleich gebraucht wird
  feld.value = localStorage.getItem('entwurf') || '';

  // ---------- Vorschau beim Warten: Haiku weiß nach gut einer Sekunde, worum es geht. Der Wirbel wird zur Wolke des Motivs, darunter steht, was kommt ----------
  async function vorschau(a, ich) {
    const b = await KI.blitz(a.frage), da = () => ich === lauf && aktuell === a && body.dataset.zustand === 'denkt'; if (!b || !da()) return;
    if (b.plan) { const q = $('.laedt'); if (q) q.after(el('span', { className: 'plan', textContent: b.plan })); }
    if (b.form && b.form !== Formen.raten(a.frage) && await Formen.laden(b.form) && da() && z.art === 'denken') { z.schriftBehalten(() => z.ahnung(b.form)); s.dirty = true; }
  }

  // ---------- Zweiter Blick: Ein schnelles Modell sieht das fertige Bild. Findet es einen groben Fehler, zeichnet Claude neu, und das Bild verwandelt sich ----------
  function pruefText(t, gut) { const p = $('#pruef'); p.textContent = t; p.classList.toggle('an', !!t); p.classList.toggle('gut', !!gut); }
  function pruefBild() {
    const blattBild = Zettel.ganz(); if (blattBild) return blattBild.toDataURL('image/jpeg', .86);
    const c = $('#schwarm'), d = s.dpr, o = 62, u = oben($('#antwort')), b = 600, k = el('canvas', { width: b, height: Math.round(b * (u - o) / s.W) }), g = k.getContext('2d'); g.fillStyle = z.w.grund; g.fillRect(0, 0, k.width, k.height); s.bild(0); g.drawImage(c, 0, o * d, c.width, (u - o) * d, 0, 0, k.width, k.height); return k.toDataURL('image/jpeg', .86);
  }
  async function nachpruefen(a, ich) {
    if (KI.profil.pruefen === false || !KI.bereit() || z.reise) return; prueft = a; try { await pruefgang(a, ich); } finally { if (ich === lauf || aktuell !== a) prueft = null; }
  }
  async function pruefgang(a, ich) {
    const da = () => ich === lauf && aktuell === a && body.dataset.zustand === 'antwort', ab = s.zeit;
    const seit = performance.now(), gut = () => { const g = (a.mehr || {}).herkunft === 'geschätzt'; pruefText(g ? 'Zahlen\ngeschätzt' : '✓ Bild\ngeprüft', !g); };
    while (da() && (s.zeit < (s.fertigUm || 0) + .3 || s.zeit < ab + (z.art === 'modell' ? 2.6 : 1))) await warte(150); if (!da()) return;
    for (let runde = 0; runde < 2; runde++) {
      pruefText(runde ? 'Prüft\nnoch mal' : 'Prüft\ndas Bild'); s.drehX = s.drehY = 0; const bild = pruefBild(), u = await KI.urteil(a.frage, $('#satz').textContent, bild); if (!da()) return;
      if (!u) { pruefText(''); return; } if (u.ok) { gut(); Klang.spiele('gut'); return; } if (runde) { pruefText(''); return; }
      pruefText('Verbessert\ndas Bild'); const einwand0 = a.einwand; void einwand0; const neu = {}, plan = []; a.einwand = u.fehler;
      try { for await (const q of KI.fragen(a.frage, a.vorher || [], neu, () => {}, a.foto, { roh: a.roh, bild, fehler: u.fehler })) { if (!da()) { KI.abbrechen(); return; } plan.push(q); } } catch (e) { if (da()) pruefText(''); return; }
      if (!da() || !neu.roh || plan.length < 2) { if (da()) pruefText(''); return; }
      // Wer gerade liest, tippt oder im Bild ist, entscheidet selbst, wann das neue Bild kommt
      if (beruehrt > seit || document.activeElement === feld || feld.value.trim() || !$('#blatt').hidden || Rundgang.laeuft()) { pruefText('Besseres\nBild da', true); if (!await new Promise((r) => { besser = r; const w = setInterval(() => { if (!da() || besser !== r) { clearInterval(w); if (besser === r) besser = null; r(false); } }, 300); })) { return; } if (!da()) return; if (Rundgang.laeuft()) Rundgang.sofort(); }
      const summe = (a.kosten || 0) + (neu.kosten || 0); Object.assign(a, { plan, roh: neu.roh, mehr: neu.mehr, weiterFrage: neu.weiterFrage, dokument: neu.dokument, von: neu.von, welt: neu.welt || a.welt, kosten: summe, uebrig: undefined });
      await fragen(a, { merken: false, gleich: true, leise: true }); ich = lauf; if (!da()) return; speichern(a); prueft = a; if ($('#quelle').hidden) { $('#hinweis').textContent = 'Fehler gefunden, neu gezeichnet'; $('#hinweis').style.opacity = 1; } const t0 = s.zeit; while (da() && (s.zeit < (s.fertigUm || 0) + .3 || s.zeit < t0 + 2.6)) await warte(150); if (!da()) return;
    }
  }

  // ---------- Verlauf mit kleinen Vorschaubildern ----------
  function gemerkt() { try { return (JSON.parse(localStorage.getItem('verlauf2')) || []).filter((v) => v && v.id); } catch (e) { return []; } }
  const offene = () => { try { return JSON.parse(localStorage.getItem('offen')) || []; } catch (e) { return []; } }, offenSetzen = (l) => { try { localStorage.setItem('offen', JSON.stringify(l.slice(0, 10))); } catch (e) { /* Speicher gesperrt */ } };
  const offenMerken = (a) => offenSetzen([{ id: a.id, frage: a.frage, vorher: a.vorher || [] }, ...offene().filter((e) => e.frage !== a.frage)]), offenWeg = (id) => offenSetzen(offene().filter((e) => e.id !== id));
  function speichern(a, mitBild = true) {
    if (a.id.startsWith('k:') && !a.roh) return; offenWeg(a.id); a.imVerlauf = true; a.abgebildet = mitBild || Zettel.da();
    const g = 320, k = el('canvas', { width: g, height: g }), x = k.getContext('2d'), d = s.dpr, h = oben($('#antwort')), q = Math.min(s.W, h - 110);
    x.fillStyle = z.w.grund; x.fillRect(0, 0, g, g); const zettelBild = Zettel.ganz(); if (mitBild && !zettelBild) { s.ohneWort = true; s.bild(0); s.ohneWort = false; }
    if (zettelBild) { x.imageSmoothingQuality = 'high'; x.drawImage(zettelBild, 0, 0, zettelBild.width, Math.min(zettelBild.width, zettelBild.height), 0, 0, g, g * Math.min(1, zettelBild.height / zettelBild.width)); } else if (mitBild) x.imageSmoothingQuality = 'high', x.drawImage($('#schwarm'), (s.W - q) / 2 * d, (h - q - 4) * d, q * d, q * d, 0, 0, g, g);
    if (a.id.startsWith('k:') && a.roh) { const { id, frage, welt: w, plan, mehr, weiterFrage, roh, kosten, dokument, von } = a; let q = [{ id, frage, welt: w, plan, mehr, weiterFrage, roh, kosten, dokument, von }, ...kiAntworten().filter((e) => e.id !== id)].slice(0, 40); while (q.length) { try { localStorage.setItem('ki-antworten', JSON.stringify(q)); break; } catch (e) { q = q.slice(0, -5); } } }
    const v = gemerkt().filter((e) => e.id !== a.id); v.unshift({ id: a.id, bild: mitBild || zettelBild ? k.toDataURL('image/webp', .74) : '' });
    for (let n = 40; n > 4; n -= 6) try { localStorage.setItem('verlauf2', JSON.stringify(v.slice(0, n))); break; } catch (e) { /* Speicher voll: ältere Bilder weglassen */ }
  }
  function suchen(t) {
    const q = t.toLowerCase(); let b = null, l = 0;
    for (const a of A) for (const w of [a.frage.toLowerCase(), ...a.worte]) if (q.includes(w) && w.length > l) { b = a; l = w.length; }
    return b;
  }

  // ---------- Blatt ----------
  let vorher;
  function blatt(titel, ...k) {
    lupeZu(); vorher = document.activeElement;
    $('#blatt-titel').textContent = titel; $('#blatt-text').replaceChildren(...k);
    $('#blatt').hidden = false; $('.inhalt').style.cssText = ''; $('.inhalt').scrollTop = 0; $('.inhalt').focus({ preventScroll: true });
  }
  function blattZu() { if ($('#blatt').hidden) return; $('#blatt').hidden = true; if (vorher) vorher.focus({ preventScroll: true }); }
  const eintrag = (a, bild) => el('button', { className: 'alt', onclick: () => fragen(a) }, ...(bild ? [el('img', { src: bild, alt: '', width: 64, height: 64 })] : []), el('span', { textContent: a.frage }));

  const formQuelle = (id) => { const [wer, liz, url] = Formen.K[id].q; return el('a', { href: url, target: '_blank', rel: 'noopener', textContent: `${wer} (${liz})` }); };
  $('#mehr').onclick = () => {
    const m = aktuell.mehr, k = [...(aktuell.uebrig || []), ...(m.text || '').split('\n')].filter(Boolean).map((t) => el('p', { textContent: t }));
    const werte = m.werte || aktuell.plan.map(([, q]) => q.balken || q.kugel).filter(Boolean).map((q) => { const lebt = q.f && z.rechne && z.rechne(q.f); return [q.name, lebt ? zahlSchreiben(z.groesster(lebt) && lebt(), q.stellen || 0) + (q.einheit ? ' ' + q.einheit : '') : q.gross || q.anzeige]; }).filter((q) => q[1]);
    if (werte.length) {
      const t = el('table'), reg = z.R && !m.werte && aktuell.plan.some(([, q]) => q.balken && q.balken.f) ? z.R.map((r) => `${r.name}: ${zahlSchreiben(z.W[r.id], String(r.schritt || 1).includes('.') ? 1 : 0).replace(/,0$/, '')} ${r.einheit || ''}`.trim()).join(' · ') : ''; if (m.kopf || reg) t.append(el('caption', { textContent: m.kopf || reg }));
      for (const [a, b, c] of werte) t.append(el('tr', {}, el('td', { textContent: a }), el('td', {}, b, ...(c ? [el('small', { textContent: c })] : []))));
      k.push(t);
    }
    if (m.quelle) k.push(el('p', {}, 'Quelle: ', el('a', { href: m.quelle[1], target: '_blank', rel: 'noopener', textContent: m.quelle[0] })));
    const formen = [...new Set(aktuell.plan.map(([, q]) => q.vorlage && q.vorlage.id).filter(Boolean))]; if (formen.length) k.push(el('p', { className: 'klein' }, formen.length > 1 ? '3D-Formen: ' : '3D-Form: ', ...formen.flatMap((id, i) => [i ? ' · ' : '', formQuelle(id)]), ', in Teilchen umgerechnet.'));
    if (aktuell.id.startsWith('k:')) k.push(el('button', { className: 'knopf2', type: 'button', onclick: herkunftBlatt }, 'Worauf beruht das?', el('small', { textContent: (m.annahmen || []).length ? 'Quelle und Annahmen, zum Ändern' : 'Quelle und Prüfung' })), el('p', { className: 'klein', textContent: `Von ${aktuell.von || 'Claude'} geschrieben, kann Fehler enthalten.` }));
    if (aktuell.dokument && aktuell.weiterFrage) k.push(el('button', { className: 'knopf2', textContent: aktuell.weiterFrage, onclick: () => stellen(aktuell.weiterFrage) }));
    else if (!aktuell.rechnung && !aktuell.id.startsWith('k:')) k.push(el('p', { className: 'klein', textContent: 'Eingebautes Beispiel, von Claude gezeichnet und vorab geprüft.' }));
    blatt('Mehr dazu', ...k);
  };
  $('#dok').onclick = () => {
    const d = aktuell.dokument, text = el('pre', { className: 'dokument' + (d.code ? ' code' : ''), textContent: d.inhalt, tabIndex: 0 }), knopf = el('button', { className: 'haupt', textContent: 'Kopieren' });
    knopf.onclick = async () => {
      let ok = false; const w = getSelection(), b = document.createRange(); b.selectNodeContents(text); w.removeAllRanges(); w.addRange(b);
      try { ok = document.execCommand('copy'); } catch (e) { /* nächster Weg */ } if (!ok) try { await navigator.clipboard.writeText(d.inhalt); ok = true; } catch (e) { /* bleibt markiert */ }
      if (ok) w.removeAllRanges(); knopf.textContent = ok ? 'Kopiert' : 'Bitte markierten Text kopieren'; setTimeout(() => { knopf.textContent = 'Kopieren'; }, 2500);
    };
    blatt(d.titel, text, knopf);
  };
  $('#verlauf').onclick = () => {
    nachbild(null);
    const v = gemerkt().map((e) => [finde(e.id), e.bild]).filter((e) => e[0]);
    const o = offene().filter((e) => !('laeuft' in body.dataset && aktuell && e.id === aktuell.id)).map((e) => el('button', { className: 'alt', onclick: () => { offenWeg(e.id); stellen(e.frage, e.vorher || []); } }, el('i', { className: 'leer', textContent: '?' }), el('span', {}, e.frage, el('em', { textContent: 'Noch ohne Antwort. Tippen fragt noch einmal.' }))));
    const karte = ([a, bild]) => el('button', { className: 'karte', onclick: () => fragen(a, { sofort: true, schnell: true }) }, bild ? el('img', { src: bild, alt: '' }) : el('i', { className: 'ohnebild' }), el('span', { textContent: a.frage }));
    blatt('Deine Bilder', ...o, ...(v.length || o.length ? (v.length ? [el('div', { className: 'galerie' }, ...v.map(karte))] : []) : [el('p', { textContent: 'Noch nichts da. Deine Antworten erscheinen hier, sobald du etwas gefragt hast.' })]));
  };
  // Blatt am Griff nach unten ziehen schließt es
  { let y0 = null, d = 0; const I = $('.inhalt'), los = () => { if (y0 === null) return; y0 = null; I.style.transition = 'transform .28s cubic-bezier(.2,.8,.2,1)'; if (d > 90) { I.style.transform = 'translateY(100%)'; setTimeout(() => { blattZu(); I.style.transform = I.style.transition = ''; }, 200); } else { I.style.transform = ''; setTimeout(() => { I.style.transition = ''; }, 300); } };
    for (const g of [$('.griff'), $('.kopf')]) { g.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; y0 = e.clientY; d = 0; g.setPointerCapture(e.pointerId); I.style.animation = 'none'; I.style.transition = 'none'; }); g.addEventListener('pointermove', (e) => { if (y0 === null) return; d = Math.max(0, e.clientY - y0); I.style.transform = `translateY(${d}px)`; }); g.addEventListener('pointerup', los); g.addEventListener('pointercancel', los); } }
  $('#zu').onclick = blattZu;
  $('#blatt').onclick = (e) => { if (e.target.id === 'blatt') blattZu(); };
  addEventListener('keydown', (e) => { if (e.key === 'Escape') { blattZu(); lupeZu(); } });

  // ---------- Bedienung ----------
  // Ohne eigenen Schlüssel führt der Vorschlag zum nächsten Beispiel, damit es immer weitergeht
  function naechste(a) { const w = finde(a.weiter), zurueck = a.folge && !KI.bereit(); if ((w && !zurueck) || KI.bereit() || a.strom) { const i = start.findIndex((e) => e.id === a.id); if (i >= 0) idx = i; return w; }   // eine Folge-Antwort führt weiter, nicht zurück
    const i = start.findIndex((e) => e.id === a.id); idx = i < 0 ? idx : i; return start[(idx + 1) % start.length]; }
  $('#weiter').onclick = () => { if (aktuell.graph) { fragen(aktuell.graph); return; } const alsBlatt = aktuell.rechnung && Zettel.ausPlan(aktuell); if (alsBlatt) { fragen(alsBlatt); return; } const w = naechste(aktuell); if (w) fragen(w); else if (aktuell.weiterFrage) stellen(aktuell.weiterFrage); };
  $('#nochmal').onclick = () => {
    if (!aktuell.id.startsWith('k:')) { fragen(aktuell, { merken: false }); return; }
    const k = (t, klein, f) => el('button', { className: 'knopf2', onclick: f }, t, el('small', { textContent: klein }));
    blatt('Nochmal', k('Noch einmal ansehen', 'Die Zeichnung baut sich neu auf.', () => fragen(aktuell, { merken: false })), ...(KI.bereit() ? [k('Neu zeichnen lassen', KI.wer() + ' zeichnet ein neues Bild. Zählt wie eine neue Frage.', () => stellen(aktuell.frage, aktuell.vorher || []))] : []));
  };
  $('#zurueck').onclick = () => history.back();
  $('#links').onclick = () => blaettern(-1); $('#rechts').onclick = () => blaettern(1);
  addEventListener('popstate', heim);
  let gesendet = -1e4;
  $('#eingabe').onsubmit = (e) => {
    e.preventDefault(); if (performance.now() - gesendet < 700 && !feld.value.trim()) return; if (feld.value.trim()) gesendet = performance.now();
    const t = feld.value.trim() || (foto ? 'Was ist das auf dem Foto?' : '');
    if (!t && body.dataset.zustand === 'antwort' && 'laeuft' in body.dataset) { retten(); KI.abbrechen(); return; }   // Anhalten: was da ist, bleibt
    if (!t && body.dataset.zustand === 'denkt') { const f = aktuell.frage, d = aktuell.davor; if (d) { fragen(d, { merken: false, sofort: true }); feld.value = f; entwurf(f); return; } history.back(); setTimeout(() => { feld.value = f; entwurf(f); }, 60); return; }   // Abbrechen holt die Frage zurück
    if (!t) { feld.focus(); return; }
    stellen(t);
  };
  // Nur reine Rechenaufgaben gehen an den eigenen Rechner, Fragen in Worten an Claude
  const nurRechnen = (t) => (t.toLowerCase().match(/[a-zäöüß]{2,}/g) || []).every((w) => /^(löse|lös|lösen|auflösen|berechne|bestimme|rechne|ausrechnen|zeichne|zeichnen|zeig|zeige|plotte|graph|graphen|funktion|gleichung|parabel|gerade|der|die|das|den|dem|von|zu|zur|nach|und|mir|bitte|mal|auf|aus|für|ist|was|wie|eine|einen|nullstellen|nullstelle|sin|cos|tan|sqrt|wurzel|ln|lg|log|exp|abs|plus|minus|hoch|durch|geteilt|gleich|quadrat|zum|pi|erklär|erkläre|erklären|schritt|schritte|schrittweise|rechenweg)$/.test(w));
  function stellen(t, frueher) {
    const alt = feld.value; if (alt.trim() === t) { feld.value = ''; entwurf(''); }   // nur was abgeschickt wurde, verschwindet aus dem Feld
    retten(); if (foto && KI.bereit()) { const f = foto; fotoSetzen(null); fragen({ id: 'k:' + Date.now(), frage: t, worte: [], strom: true, vorher: [], foto: f }); return; }
    const fertig = A.find((a) => a.frage.toLowerCase() === t.toLowerCase()); if (fertig) { fragen(fertig); return; }
    const da = KI.bereit(), r = !da || nurRechnen(t) ? window.rechenPlan(t) : null; if (r) { fragen(alsZettel(r)); return; }
    if (da) {
      const vorher = frueher || (body.dataset.zustand !== 'start' && aktuell && !aktuell.roh && aktuell.vorher ? aktuell.vorher : body.dataset.zustand === 'antwort' && aktuell && aktuell.roh ? [...(aktuell.vorher || []), { frage: aktuell.frage, roh: aktuell.roh, foto: aktuell.foto }].slice(-2) : []);
      fragen({ id: 'k:' + Date.now(), frage: t, worte: [], strom: true, vorher }); return;
    }
    const a = suchen(t); if (a) { fragen(a); return; }
    feld.blur(); feld.value = alt; entwurf(alt);
    blatt('Eigene Fragen brauchen einen Zugang', ...(H && H.gptAnmelden ? [el('p', { textContent: 'Hast du ChatGPT Plus oder Pro? Dann melde dich an und frag los. Es läuft über dein Abo, BitDraw kostet nichts extra.' }), gptKnopf(), el('p', { className: 'klein', textContent: GPT_NEU }), el('button', { className: 'knopf2', onclick: () => profilZeigen('', true) }, 'Anderer Weg: Claude', el('small', { textContent: 'Mit eigenem API-Schlüssel, meist 6 bis 18 Cent pro Frage' })), el('p', { className: 'klein', textContent: 'Deine Frage bleibt so lange im Feld stehen.' })] : [el('p', { textContent: 'Die Antworten schreibt die KI Claude. Eine Frage kostet etwa 6 Cent, die erste nach einer Pause etwa 18 Cent. Mit 5 $ kommst du auf ungefähr 30 bis 80 Fragen. Du lädst das Geld selbst bei der Firma Anthropic auf, BitDraw verdient daran nichts.' }), el('button', { className: 'haupt', textContent: 'Zugang einrichten', onclick: () => profilZeigen('', true) })]),
      el('h3', { textContent: 'Das geht kostenlos' }), el('p', { textContent: 'Rechnen, zum Beispiel 3x + 5 = 20 oder y = x² − 4, und diese Beispiele:' }), ...start.map((q) => eintrag(q)));
  }

  // ---------- Profil und Zugang ----------
  const geld = (d) => (d < .01 ? 'weniger als 0,01 $' : d.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' $');
  let bilder = 0;
  function wahl(titel, werte, jetzt, setzen) {
    const g = el('div', { className: 'wahl' }); g.setAttribute('role', 'radiogroup'); g.setAttribute('aria-label', titel);
    for (const [w, t, klein] of werte) { const b = el('button', { type: 'button', onclick: () => { setzen(w); KI.merken(); for (const q of g.children) q.setAttribute('aria-checked', q === b); } }, t, ...(klein ? [el('small', { textContent: klein })] : [])); b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', w === jetzt); g.append(b); }
    return el('section', {}, el('h3', { textContent: titel }), g);
  }
  // Schalter wie in den Einstellungen des Handys: Zeile mit Namen, Erklärung und Riegel
  function schalter(titel, klein, an, setzen) {
    const b = el('button', { className: 'schalter', type: 'button', onclick: () => { an = !an; b.setAttribute('aria-checked', an); setzen(an); KI.merken(); } }, el('span', {}, titel, el('small', { textContent: klein })), el('i')); b.setAttribute('role', 'switch'); b.setAttribute('aria-checked', an); return b;
  }
  // ---------- ChatGPT: Anmeldung im Browser, bezahlt wird mit dem eigenen Abo ----------
  const NUTZUNG = 'https://chatgpt.com/settings/usage', nutzungKnopf = (art) => el('a', { className: art + ' wieknopf', href: NUTZUNG, textContent: 'Nutzung verwalten' });
  const GPT_NEU = 'Neu und auf einem echten Handy noch nicht geprüft. Klappt die Anmeldung nicht, nimm den Weg mit eigenem Schlüssel.', DATENSCHUTZ = 'https://github.com/Henner4746/bitdraw/blob/main/DATENSCHUTZ.md';
  function gptKnopf() {   // Aussehen nach den Vorgaben von OpenAI für diesen Knopf
    const hell = Zeichner.hell, b = el('button', { className: 'gptknopf' + (hell ? ' schwarz' : ''), type: 'button' }, el('img', { src: `bilder/chatgpt-logo-${hell ? 'white' : 'black'}.svg`, alt: '' }), el('span', { textContent: 'Mit ChatGPT fortfahren' })); b.setAttribute('data-oai-siwc-button', '');
    b.onclick = () => { b.lastChild.textContent = 'Weiter im Browser …'; H.gptAnmelden(); setTimeout(() => { if (b.isConnected) b.lastChild.textContent = 'Mit ChatGPT fortfahren'; }, 8000); }; return b;
  }
  window.vomChatGpt = (t) => {
    zugangNeu(); if (t) { profilZeigen(t, true); return; } KI.profil.anbieter = 'chatgpt'; KI.merken();
    blatt('Du nutzt jetzt dein ChatGPT-Abo', el('p', { textContent: 'Deine Fragen in BitDraw zählen zur Nutzung, die in deinem ChatGPT-Abo steckt. In den ChatGPT-Einstellungen siehst du, wie viel das ist, und kannst eine Grenze für BitDraw setzen.' }), el('button', { className: 'haupt', textContent: 'Verstanden', onclick: () => { blattZu(); if (body.dataset.zustand === 'start') feld.focus(); } }), nutzungKnopf('knopf2'));
  };
  window.vomModelle = (L) => { if (Array.isArray(L) && L.length) halte('gpt-modelle', JSON.stringify(L.filter((m) => m && typeof m.slug === 'string').map((m) => ({ slug: m.slug.slice(0, 60), name: String(m.name || m.slug).slice(0, 60) })).slice(0, 20))); };
  if (H && H.gptListe && KI.gptDa()) setTimeout(() => H.gptListe(), 4000);
  function gptTeil() {
    const k = el('section', {}, el('h3', { textContent: 'ChatGPT' })), M = KI.gptModelle();
    if (!KI.gptDa()) { k.append(el('p', { textContent: 'Mit ChatGPT Plus oder Pro zeichnest du ohne Extrakosten: Deine Fragen laufen über dein Abo.' }), gptKnopf(), el('p', { className: 'klein', textContent: GPT_NEU }), el('p', { className: 'klein', textContent: 'Du meldest dich im Browser bei OpenAI an, BitDraw sieht dein Passwort nie. Danach gehen deine Fragen direkt an OpenAI.' })); return k; }
    k.append(el('p', { textContent: `Angemeldet${H.gptKonto() ? ' als ' + H.gptKonto() : ''}. Deine Fragen laufen über dein ChatGPT-Abo.` }), el('div', { className: 'zwei' }, nutzungKnopf('knopf2'), el('button', { textContent: 'Abmelden', onclick: (e) => { if (e.target.dataset.sicher) { e.target.textContent = 'Meldet ab'; H.gptAbmelden(); } else { e.target.dataset.sicher = 1; e.target.textContent = 'Wirklich abmelden?'; } } })));
    if (M.length > 1) k.append(wahl('Modell', M.slice(0, 5).map((m) => [m.slug, m.name.replace(/^GPT-/i, ''), '']), KI.gptModell('zeichnen'), (w) => { KI.profil.gptModell = w; })); return k;
  }
  function profilZeigen(meldung, auf) {
    const p = KI.profil, da = KI.bereit(), k = KI.kosten(), feldchen = (t, w, max, platz, setzen) => { const i = el('input', { value: w, maxLength: max, placeholder: platz, onchange: () => { setzen(i.value.trim()); KI.merken(); } }); return el('label', {}, t, i); };
    const zugang = el('section', {}, el('h3', { textContent: 'Claude mit eigenem Schlüssel' })), hatC = KI.claudeDa() || (da && !KI.gptDa()), mitG = !!(H && H.gptAnmelden), gesagt = typeof meldung === 'string' && meldung ? [el('p', { className: 'meldung', textContent: meldung })] : [];
    if (!H) zugang.append(el('p', { textContent: 'Den Zugang kannst du nur in der Android-App einrichten.' }));
    else if (hatC) zugang.append(el('p', { textContent: `Eigener API-Schlüssel, endet auf ${H.schluesselEnde()}. Diesen Monat: ${k.fragen === 1 ? '1 Frage' : k.fragen + ' Fragen'}, ${k.fragen ? 'etwa ' + geld(k.summe) : 'keine Kosten'}.` }), el('div', { className: 'zwei' }, el('button', { textContent: 'Schlüssel ändern', onclick: () => H.schluesselFragen() }), el('button', { textContent: 'Entfernen', onclick: (e) => { if (e.target.dataset.sicher) H.schluesselWeg(); else { e.target.dataset.sicher = 1; e.target.textContent = 'Wirklich entfernen?'; } } })));
    else { const ol = el('ol', { className: 'schritte' }); ol.append(el('li', {}, el('a', { href: 'https://platform.claude.com/settings/keys', textContent: 'Claude Console öffnen' }), ' und ein Konto anlegen.'), el('li', { textContent: 'Unter „Billing“ Guthaben aufladen, zum Beispiel 5 $.' }), el('li', { textContent: 'Unter „API keys“ einen Schlüssel erstellen. Das ist ein langes Passwort, nur für diese App. Kopieren und hier eingeben.' }));
      zugang.append(el('p', { textContent: 'Claude beantwortet deine eigenen Fragen. Bezahlt wird pro Frage direkt bei Anthropic, etwa 6 Cent, für die erste nach einer Pause etwa 18 Cent. Ein Claude-Abo gilt dafür nicht.' }), ol, el('button', { className: 'haupt', textContent: 'Schlüssel eingeben', onclick: () => H.schluesselFragen() }), el('p', { className: 'klein', textContent: 'Der Schlüssel bleibt verschlüsselt auf diesem Handy. Deine Fragen gehen direkt an Anthropic, sonst an niemanden. Beim voreingestellten Modell speichert Anthropic sie 30 Tage.' })); }
    const beide = KI.claudeDa() && KI.gptDa() ? [wahl('Wer zeichnet?', [['chatgpt', 'ChatGPT', 'über dein Abo'], ['claude', 'Claude', 'meist 6 bis 18 Cent']], KI.anbieter(), (w) => { p.anbieter = w; })] : [], schluesselTeil = mitG && !hatC ? el('details', {}, el('summary', { textContent: 'Oder: Claude mit eigenem Schlüssel' }), el('div', {}, zugang)) : zugang;
    const kosten = hatC ? [wahl('Modell', Object.entries(KI.MODELLE).map(([id, m]) => [id, m.name, m.text]), p.modell, (w) => { p.modell = w; }), wahl('Monatsgrenze', [[2, '2 $'], [5, '5 $'], [20, '20 $'], [0, 'keine']], p.grenze, (w) => { p.grenze = w; }), el('p', { className: 'klein', textContent: 'Die Kosten sind geschätzt. Genau steht es in der Claude Console.' })] : [];
    const klappe = el('details', { open: !!auf || typeof meldung === 'string' }, el('summary', { textContent: 'Zugang und Kosten' }), el('div', {}, ...gesagt, ...beide, ...(mitG ? [gptTeil()] : []), schluesselTeil, ...kosten));
    const zahl = (g, klein) => el('div', {}, el('b', { textContent: g }), el('small', { textContent: klein })), n = gemerkt(), album = n.filter((e) => e.bild).slice(0, 5).map((e) => el('img', { src: e.bild, alt: '' }));
    const kopfK = el('section', { className: 'ausweis' }, el('div', { className: 'album' }, ...album), el('strong', { textContent: p.name ? `Hallo ${p.name}` : 'Deine Welt in Punkten' }), el('div', { className: 'zahlen' }, zahl(n.length, n.length === 1 ? 'Bild' : 'Bilder'), ...(da ? [zahl(k.fragen, 'Fragen im Monat'), KI.anbieter() === 'chatgpt' ? zahl('Abo', 'von ChatGPT') : zahl(k.fragen ? geld(k.summe) : '0 $', 'geschätzt')] : [zahl(start.length, 'Beispiele')])));
    const oeffne = auf || (typeof meldung === 'string' && meldung), eigene = da ? null : el('details', { open: !!oeffne }, el('summary', { textContent: 'Eigene Fragen stellen' }), el('div', {}, ...gesagt, ...(mitG ? [gptTeil()] : []), schluesselTeil));
    blatt('Profil', kopfK, ...(da ? [] : oeffne ? [eigene] : [el('p', { className: 'klein', textContent: `Kostenlos und ohne Anmeldung: ${start.length} Beispiele, Mathe und Rechnen.` }), eigene]),
      wahl('Erkläre es mir', [['einfach', 'Einfach'], ['normal', 'Normal'], ['genau', 'Genau']], p.stufe, (w) => { p.stufe = w; }),
      el('section', {}, feldchen('Name', p.name, 30, 'freiwillig', (w) => { p.name = w; }), feldchen('Über dich', p.umfeld, 160, 'z. B. 9. Klasse, mag Autos', (w) => { p.umfeld = w; })),
      wahl('Aussehen', [[false, 'Kino', 'dunkel, mit Licht'], [true, 'Papier', 'hell, wie gedruckt']], !!p.papier, (w) => { if (!!p.papier === w) return; p.papier = w; KI.merken(); if (!aktuell) { zeige(idx); return; } blattZu(); if ('laeuft' in body.dataset) { neuOptik = true; pruefText('Look wechselt\ngleich'); } else neuZeichnen(); }),   // solange Claude zeichnet, läuft die Antwort zu Ende und wechselt dann
      el('section', { className: 'gruppe' },
        schalter('Töne und Erzählstimme', 'Still, wenn dein Handy stumm ist', p.ton !== false, (w) => { p.ton = w; Klang.schalten(w); if (w) Klang.spiele('gut'); }),
        ...(H && H.stimmen ? [stimmzeile()] : []),
        schalter('Vibration', 'Beim Berühren spürst du das Bild', p.fuehlen !== false, (w) => { p.fuehlen = w; fuehlen('tipp'); }),
        schalter('Kippen und Schütteln', 'Handy neigen schaut herum, Schütteln zerlegt', p.kippen !== false, (w) => { p.kippen = w; s.neigZiel = [0, 0]; }),
        schalter('Bilder prüfen lassen', 'Ein zweiter Blick findet Fehler', p.pruefen !== false, (w) => { p.pruefen = w; })),
      ...(da ? [klappe] : []),
      ...(H && H.version ? [el('section', {}, el('h3', { textContent: `Version ${H.version()}` }), gesucht = el('p', { className: 'klein', textContent: 'Updates kommen automatisch.' }), el('div', { className: 'zwei' }, el('button', { textContent: 'Jetzt suchen', onclick: () => { gesucht.textContent = 'Wird gesucht'; H.updateSuchen(); } })))] : []),
      el('p', { className: 'klein' }, 'BitDraw ist quelloffen (AGPL-3.0): ', el('a', { href: 'https://github.com/Henner4746/bitdraw', target: '_blank', rel: 'noopener', textContent: 'Quellcode auf GitHub' }), ' · ', el('a', { href: DATENSCHUTZ, target: '_blank', rel: 'noopener', textContent: 'Datenschutz' })),
      el('details', {}, el('summary', { textContent: 'Wer die 3D-Formen gemacht hat' }), el('div', {}, el('p', { className: 'klein', textContent: 'Die Formen stammen von Museen, der NASA, Forschern und Künstlern, die sie frei zur Verfügung stellen. Die App hat sie in Teilchen umgerechnet, teils umgefärbt und beim Oktopus verformt. Häufige Formen stecken in der App, seltene lädt sie beim ersten Mal von einem Server. Der Server sieht dabei nur den Namen der Form, nie deine Frage.' }), ...Object.keys(Formen.K).sort((a, b) => Formen.K[a].n.localeCompare(Formen.K[b].n, 'de')).map((id) => el('p', { className: 'klein' }, Formen.K[id].n + ': ', formQuelle(id))))),
      el('p', { className: 'klein', textContent: bilder ? `Dieses Handy zeichnet gerade ${bilder} ${bilder === 1 ? 'Bild' : 'Bilder'} pro Sekunde.` : '' }));
  }
  // ---------- Erzählstimme aussuchen: antippen spielt sie vor und merkt sie ----------
  function stimmzeile() { const b = el('button', { className: 'schalter', type: 'button', onclick: stimmenZeigen }, el('span', {}, 'Stimme aussuchen', el('small', { textContent: 'Anhören und die schönste nehmen' }))); return b; }
  function stimmenZeigen() { blatt('Wer soll vorlesen?', el('p', { className: 'klein', textContent: 'Die Stimmen deines Handys werden gesucht.' })); H.stimmen(); }
  window.vomStimmen = (j) => {
    if ($('#blatt').hidden || $('#blatt-titel').textContent !== 'Wer soll vorlesen?') return; let wahlId = j.wahl; const L = j.stimmen, nr = {};
    const name = (v) => { const k = v.id.replace(/-(network|local)$/, ''); nr[v.von] = nr[v.von] || []; if (!nr[v.von].includes(k)) nr[v.von].push(k); return `${v.von} ${nr[v.von].indexOf(k) + 1}`; };
    const knopf = (id, t, klein) => { const b = el('button', { className: 'knopf2', type: 'button', onclick: () => { wahlId = id; H.stimmeWaehlen(id); for (const q of b.parentNode.children) q.setAttribute('aria-pressed', q === b); H.sprich('Stell dir vor, du stehst auf dem Mond. Die Erde hängt über dir, blau und weiß.', 'de-DE'); } }, t, el('small', { textContent: klein })); b.setAttribute('aria-pressed', wahlId === id); return b; };
    const alle = [...L].sort((a, b) => a.id.localeCompare(b.id)); alle.forEach(name); const teil = (netz) => alle.filter((v) => !!v.netz === netz).map((v) => knopf(v.id, name(v), netz ? 'aus dem Netz' : 'auf dem Handy'));
    blatt('Wer soll vorlesen?', ...(L.length ? [el('p', { className: 'klein', textContent: 'Antippen spielt die Stimme vor und merkt sie sich.' }),
      el('section', { className: 'stimmen' }, knopf('', 'Automatisch', 'Die beste Stimme auf dem Handy'), ...teil(true), ...teil(false)),
      el('p', { className: 'klein', textContent: 'Stimmen aus dem Netz klingen natürlicher. Dafür geht der vorgelesene Text an den Anbieter der Stimme, meist Google. Ohne Internet liest die Stimme vom Handy weiter.' })]
      : [el('p', { textContent: 'Auf diesem Handy ist keine deutsche Stimme eingerichtet. Du findest sie in den Android-Einstellungen unter „Text-in-Sprache“.' })]));
  };

  // ---------- Updates ----------
  let gesucht = null;   // Textzeile im Profil, die auf das Suchergebnis wartet
  const punkte = (l) => { const u = el('ul', { className: 'punkteliste' }); for (const t of l) u.append(el('li', { textContent: t })); return u; };
  function updateZeigen(u) { blatt(`Version ${u.name} ist da`, ...(u.neu.length ? [punkte(u.neu)] : []), el('button', { className: 'haupt', textContent: 'Jetzt installieren', onclick: (e) => { e.target.textContent = 'Wird installiert'; H.updateInstallieren(); } }), el('p', { className: 'klein', textContent: 'Die App schließt sich dabei kurz, öffne sie danach einfach wieder. Schlüssel und Verlauf bleiben erhalten.' })); }
  window.vomUpdate = (u) => {
    const b = $('#update');
    if (u.stand === 'bereit') { b.textContent = `Update ${u.name}`; b.hidden = false; b.onclick = () => updateZeigen(u); try { localStorage.setItem('neu-' + u.name, JSON.stringify(u.neu)); } catch (e) { /* Speicher gesperrt */ } }
    if (gesucht && gesucht.isConnected) { gesucht.textContent = { bereit: `Version ${u.name} ist geladen.`, aktuell: 'Du hast die neueste Version.', fehler: 'Das Update hat nicht geklappt. Versuch es später noch einmal.' }[u.stand] || ''; if (u.stand === 'bereit') updateZeigen(u); }
  };
  if (H && H.version) {   // Nach einem Update einmal zeigen, was neu ist
    const v = H.version(), vorher2 = localStorage.getItem('version'), neu = JSON.parse(localStorage.getItem('neu-' + v) || '[]'); localStorage.setItem('version', v);
    if (vorher2 && vorher2 !== v && neu.length) { const b = $('#update'); b.textContent = `Neu in ${v}`; b.hidden = false; b.onclick = () => { b.hidden = true; localStorage.removeItem('neu-' + v); blatt(`Neu in Version ${v}`, punkte(neu)); }; }
  }
  $('#profil').onclick = () => profilZeigen();
  function zugangNeu() { const da = KI.bereit(); $('#foto').hidden = !da || !(H && H.foto); $('#modus').hidden = !da; $('#ohne').hidden = da; $('#modus').textContent = KI.profil.gruendlich ? 'Gründlich' : 'Schnell'; feld.placeholder = PLATZ = da ? 'Deine Frage' : 'Frage oder 3x + 5 = 20'; }
  $('#modus').onclick = () => {
    const k = (an, t, klein) => { const b = el('button', { className: 'knopf2', onclick: () => { KI.profil.gruendlich = an; KI.merken(); zugangNeu(); blattZu(); } }, t, el('small', { textContent: klein })); b.setAttribute('aria-pressed', KI.profil.gruendlich === an); return b; };
    blatt(`Wie soll ${KI.wer()} antworten?`, k(false, 'Schnell', 'Für die meisten Fragen. Dauert meist 10 bis 30 Sekunden.'), k(true, 'Gründlich', 'Denkt länger nach und sucht mehr im Netz. Gut für Schweres, verbraucht mehr.'), ...(KI.anbieter() === 'chatgpt' ? [el('p', { className: 'klein' }, 'Läuft über dein ChatGPT-Abo. ', el('a', { href: NUTZUNG, textContent: 'Nutzung verwalten' }))] : []));
  };
  $('#ohne button').onclick = () => profilZeigen('', true);
  // ---------- Foto zur Frage: bleibt auf dem Handy, geht nur mit der Frage an Claude und wird nicht gespeichert ----------
  let foto = null; function fotoSetzen(d) { foto = d; $('#anhang').hidden = !d; $('#anhang img').src = d || 'data:,'; feld.placeholder = d ? 'Frage dazu' : PLATZ; if (d) { $('#feld').focus(); } }
  $('#foto').onclick = () => { const k = (t, klein, art) => el('button', { className: 'knopf2', onclick: () => { blattZu(); H.foto(art); } }, t, el('small', { textContent: klein })); blatt('Foto zur Frage', k('Aufnehmen', 'Zum Beispiel ein Gerät, eine Pflanze oder eine Matheaufgabe.', 'kamera'), k('Aus der Galerie', 'Ein Bild, das du schon hast.', 'galerie'), el('p', { className: 'klein', textContent: `Das Foto geht nur mit deiner Frage an ${KI.wer()} und wird in der App nicht gespeichert.` })); };
  $('#anhang button').onclick = () => fotoSetzen(null);
  window.vomFoto = (d) => { if (typeof d === 'string' && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(d)) { blattZu(); fotoSetzen(d); } };
  addEventListener('keydown', (e) => { if (e.key === 'Escape') { if (Rundgang.laeuft()) Rundgang.zu(); else blattZu(); } });
  // ---------- Rundgang ----------
  $('#rundgang').onclick = () => { const a = aktuell; lupeZu(); if (z.zerlegt && z.zerlegt.ziel) z.zerlegen(); fuehlen('rast'); Rundgang.starten({ z, s, a, ton: { stimme: KI.profil.stimme !== false, setzen: (j) => { KI.profil.stimme = j; KI.merken(); } }, ende: () => { if (z.art === 'modell' && s.fest) z.einpassen(); } }); };
  $('#film-vor').onclick = () => Rundgang.weiter(-1); $('#film-nach').onclick = () => Rundgang.weiter(1); $('#film-halt').onclick = () => { fuehlen('tipp'); Rundgang.pause(!$('#film').classList.contains('pause')); }; $('#film-nochmal').onclick = () => Rundgang.vonVorn(); $('#film-fertig').onclick = () => Rundgang.zu();
  $('#film-zu').onclick = () => Rundgang.zu(); $('#film-ton').onclick = () => Rundgang.stimme();
  { let druck = 0, y0 = 0, uhr = 0, gehalten = false; const F = $('#film'); F.onpointerdown = (e) => { if (e.target.closest('button')) return; druck = performance.now(); y0 = e.clientY; gehalten = false; if (F.classList.contains('pause')) return; uhr = setTimeout(() => { gehalten = true; Rundgang.pause(true); }, 260); }; F.onpointerup = (e) => { if (!druck) return; clearTimeout(uhr); druck = 0; if (gehalten) { Rundgang.pause(false); return; } if (e.clientY - y0 > 70) { Rundgang.zu(); return; } fuehlen('tipp'); Rundgang.weiter(e.clientX < innerWidth * .32 ? -1 : 1); }; F.onpointercancel = () => { clearTimeout(uhr); if (gehalten) Rundgang.pause(false); druck = 0; }; }
  // Ruft die Android-Hülle auf
  window.vomZugang = (t) => { zugangNeu(); profilZeigen(t); };
  window.vonAussen = (t, gesprochen) => {
    t = String(t).trim().slice(0, 2000); if (!t) return; blattZu(); if (Rundgang.laeuft()) Rundgang.zu();
    if (gesprochen === true) { stellen(t); return; }
    feld.value = t; entwurf(t); feld.focus();   // Aus einer anderen App: nur hinlegen. Gefragt wird erst, wenn der Mensch selbst sendet, denn jede Frage kostet sein Guthaben.
  };
  window.zurueckGehen = () => { if (Rundgang.laeuft()) { Rundgang.zu(); return true; } if (!$('#blatt').hidden) { blattZu(); return true; } if (body.dataset.zustand !== 'start') { history.back(); return true; } return false; };

  // Startseite: wischen blättert, tippen fragt. Gilt auch auf dem Vorschlag.
  let sx = null, gewischt = false;
  $('#start').addEventListener('pointerdown', (e) => { sx = e.clientX; gewischt = false; });
  addEventListener('pointerup', (e) => { if (sx === null) return; const d = e.clientX - sx; sx = null; if (Math.abs(d) > 35) { gewischt = true; blaettern(d < 0 ? 1 : -1); } });
  addEventListener('pointercancel', () => { sx = null; });
  $('#vorschlag').onclick = () => { if (!gewischt) fragen(start[idx]); gewischt = false; };

  const SR = window.SpeechRecognition || window.webkitSpeechRecognition, mikro = $('#mikro'); let PLATZ = feld.placeholder;
  if (H) mikro.onclick = () => { if (performance.now() - gesendet > 1000) H.sprechen(); };   // Wer zweimal schnell auf Abschicken tippt, meint nicht das Mikrofon
  else if (!SR) mikro.style.display = 'none';
  else mikro.onclick = () => {
    const r = new SR(); r.lang = 'de-DE'; r.interimResults = true;
    mikro.classList.add('hoert'); feld.placeholder = 'Ich höre zu';
    r.onresult = (e) => { feld.value = [...e.results].map((q) => q[0].transcript).join(''); if (e.results[e.results.length - 1].isFinal) $('#eingabe').requestSubmit(); };
    r.onerror = () => { feld.placeholder = 'Mikrofon geht nicht, bitte tippen'; setTimeout(() => { feld.placeholder = PLATZ; }, 3500); };
    r.onend = () => { mikro.classList.remove('hoert'); if (feld.placeholder === 'Ich höre zu') feld.placeholder = PLATZ; };
    try { r.start(); } catch (e) { mikro.classList.remove('hoert'); feld.placeholder = PLATZ; }
  };

  let filmt = false;
  async function clipMachen(a) {
    const balken = el('progress', { max: 1, value: 0 }), text = el('p', { textContent: 'Die Antwort zeichnet sich noch einmal, Bild für Bild.' }), stopp = el('button', { className: 'knopf2', textContent: 'Abbrechen', onclick: () => blattZu() }); let weg = false; blatt('Clip wird gemacht', text, balken, stopp); filmt = true;
    const da = () => !$('#blatt').hidden && balken.isConnected;
    try {
      const b = await Weiter.clip(a, (v) => { balken.value = v; }, () => (weg = !da())); const u = URL.createObjectURL(b), v = el('video', { src: u, className: 'vorschau', controls: true, loop: true, muted: true, autoplay: true, playsInline: true }), k = el('button', { className: 'haupt', textContent: H ? 'Clip verschicken' : 'Clip speichern' }); fuehlen('rast');
      k.onclick = async () => { if (!H) { el('a', { href: u, download: 'bitdraw.mp4' }).click(); return; } k.textContent = 'Wird übergeben'; const d = new Uint8Array(await b.arrayBuffer()), nr = H.teilenAnfang ? H.teilenAnfang() : 0; for (let i = 0; i < d.length; i += 393216) { let t = ''; const q = d.subarray(i, i + 393216); for (let j = 0; j < q.length; j += 8192) t += String.fromCharCode(...q.subarray(j, j + 8192)); H.teilenStueck(nr, btoa(t)); await warte(0); } H.teilenFertig(nr, 'mp4', a.frage); k.textContent = 'Clip verschicken'; };
      blatt('Dein Clip', v, k);
    } catch (e) { if (!weg) { console.error(e); blatt('Das hat nicht geklappt', el('p', { textContent: 'Dieses Handy kann den Clip gerade nicht aufnehmen. Das Bild und der Link gehen trotzdem.' })); } } finally { filmt = false; }
  }
  $('#teilen').onclick = async () => {
    if (mengeStill && mengeStill()) { const ich = lauf; await warte(1500); if (ich !== lauf) return; }   // die Vorführung nicht mittendrin fotografieren
    if ($('.reihe').style.visibility === 'hidden' && !aktuell.strom) { const ich = lauf, t0 = Date.now(); pruefText('Gleich\nfertig'); while (ich === lauf && $('.reihe').style.visibility === 'hidden' && Date.now() - t0 < 25000) await warte(150); if (ich !== lauf) return; await warte(1600); pruefText(''); if (ich !== lauf) return; }   // erst das fertige Bild teilen
    const c = $('#schwarm'), k = el('canvas'), g = k.getContext('2d'), d = s.dpr, d0 = d, ende = oben($('#antwort'));
    lupeZu(); s.fokusMix = 0;
    const zl = z.umbrechen($('#satz').textContent.trim(), 17, 400, s.W - 40), q = aktuell.mehr && aktuell.mehr.quelle; k.width = c.width; k.height = Math.round((ende + 24 + zl.length * 24 + (q ? 64 : 44)) * d);
    g.fillStyle = z.w.grund; g.fillRect(0, 0, k.width, k.height); { const v = g.createRadialGradient(k.width / 2, ende * .46 * d, 0, k.width / 2, ende * .46 * d, k.width * .85); v.addColorStop(0, 'rgba(255,255,255,.09)'); v.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = v; g.fillRect(0, 0, k.width, k.height); }
    s.bild(0); g.drawImage(c, 0, 0, c.width, ende * d, 0, 0, c.width, ende * d);
    g.scale(d, d); g.fillStyle = z.w.tinte; g.font = '400 17px Overpass';
    zl.forEach((t, i) => g.fillText(t, 20, ende + 24 + i * 24));
    const fuss = ende + 24 + zl.length * 24 + 18; g.fillStyle = z.w.leise; g.font = '400 14px Overpass'; if (q) g.fillText(z.umbrechen('Quelle: ' + q[0], 14, 400, s.W - 40)[0], 20, fuss); const von = formCredit(z.formen); g.textAlign = 'right'; g.fillText('BitDraw', s.W - 20, fuss + (q ? 20 : 0)); g.textAlign = 'left'; if (von) { g.font = '400 12px Overpass'; g.fillText(z.umbrechen(von, 12, 400, s.W - 140)[0], 20, fuss + (q ? 20 : 0)); }
    const ganz = Zettel.ganz(); if (ganz) { k.width = ganz.width; k.height = ganz.height + 56; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#fbf8ee'; g.fillRect(0, 0, k.width, k.height); g.drawImage(ganz, 0, 0); g.fillStyle = '#5b6486'; g.font = '400 26px Overpass'; g.textAlign = 'right'; g.fillText('BitDraw', k.width - 28, k.height - 18); }
    const b = await new Promise((r) => k.toBlob(r, 'image/png')), name = aktuell.id.replace(/[^a-z0-9]+/gi, '-') + '.png', f = new File([b], name, { type: 'image/png' });
    const u = URL.createObjectURL(b), meldung = el('p', { className: 'klein' }), knopf = el('button', { className: 'haupt' });
    if (H) { knopf.textContent = 'Bild verschicken'; knopf.onclick = () => { const l = new FileReader(); l.onload = () => H.teilen(l.result, aktuell.frage); l.readAsDataURL(b); }; }
    else if (navigator.canShare && navigator.canShare({ files: [f] })) { knopf.textContent = 'Bild verschicken'; knopf.onclick = () => navigator.share({ files: [f] }).catch(() => {}); }
    else { knopf.textContent = 'Bild speichern'; knopf.onclick = () => { el('a', { href: u, download: name }).click(); meldung.textContent = 'Gespeichert im Ordner Downloads.'; }; }
    const a = aktuell, gross = (t, klein, f) => el('button', { className: 'knopf2', onclick: f }, t, el('small', { textContent: klein }));
    const link = gross('Link verschicken', 'Beim anderen zeichnet sich die Antwort im Browser von selbst. Frage und Antwort stecken im Link, auf keinem Server. Sehen kann sie jeder, der den Link bekommt.', async () => { let l; try { l = await Weiter.packen(a); } catch (e) { meldung.textContent = 'Das geht auf diesem Gerät nicht.'; return; } if (H && H.teilenText) H.teilenText(l, a.frage); else if (navigator.share) navigator.share({ title: a.frage, url: l }).catch(() => {}); else try { await navigator.clipboard.writeText(l); meldung.textContent = 'Link kopiert.'; } catch (e) { meldung.textContent = l; } });
    const film = gross('Clip machen', 'Ein Video im Hochformat, zum Beispiel für TikTok oder den Status.', () => clipMachen(a)); const alsText = Weiter.text(a, $('#satz').textContent.trim()), textKnopf = gross(H && H.teilenNur ? 'Als Text verschicken' : 'Text kopieren', 'Antwort, Zahlen und Listen zum Weiterschicken oder Einfügen.', async () => { if (H && H.teilenNur) { H.teilenNur(alsText, a.frage); return; } try { await navigator.clipboard.writeText(alsText); meldung.textContent = 'Text kopiert.'; } catch (e) { meldung.textContent = 'Kopieren geht auf diesem Gerät nicht.'; } });
    const blattKnopf = gross('Als Blatt zum Drucken', 'Eine helle Seite als PDF: Bild, Antwort und das Wichtigste.', async () => { const d = await Weiter.merkblatt(a, $('#satz').textContent.trim(), k, { punkte: z.treffer.filter((q) => q.info && q.name).map((q) => [q.name, q.info]), zettel: Zettel.ganz(), ende: ende * d0, titelBis: z.o !== undefined ? Math.max(0, (s.mitte[1] + z.o - 8) * d0) : 0 }); if (H && H.teilenDatei) H.teilenDatei(await Weiter.base64(d), 'pdf', a.frage); else { el('a', { href: URL.createObjectURL(d), download: 'bitdraw.pdf' }).click(); meldung.textContent = 'Gespeichert im Ordner Downloads.'; } });
    blatt('Teilen', el('img', { src: u, alt: 'Vorschau des Bildes', className: 'vorschau' }), knopf, textKnopf, blattKnopf, ...(window.FORMEN_ORT && a.plan && !a.rechnung && a.id.startsWith('k:') ? [link] : []), ...(a.plan && a.plan[0][1].kopf && a.plan[0][1].kopf.art !== 'zettel' && window.VideoEncoder ? [film] : []), meldung);
  };

  // ---------- Regler ----------
  let vorfuehrung = 0; const zahlText = (v, r) => v.toLocaleString('de-DE', { maximumFractionDigits: r.schritt >= 1 ? 0 : r.schritt >= .1 ? 1 : 2 }) + (r.einheit ? '\u00a0' + r.einheit : '');
  function reglerBauen(R) {
    const k = $('#regler'); cancelAnimationFrame(vorfuehrung); k.replaceChildren(); k.hidden = !R.length; if (!R.length) return;
    for (const r of R) {
      const w = el('b', { textContent: zahlText(r.start, r) }), e = el('input', { type: 'range', min: r.von, max: r.bis, step: r.schritt, value: r.start }); e.setAttribute('aria-label', r.name); const voll = () => { const a = (e.value - r.von) / (r.bis - r.von); e.style.setProperty('--voll', a * 100 + '%'); if (e.parentNode) e.parentNode.style.setProperty('--x', `calc(15px + (100% - 30px) * ${a})`); }; let letzte = r.start;
      e.oninput = () => { if (!e.dataset.zeigt) { cancelAnimationFrame(vorfuehrung); halte('regler-kennt', 1); } const v = +e.value; w.textContent = zahlText(v, r); voll(); z.reglerSetzen(r.id, v); if (!e.dataset.zeigt && Math.abs(v - letzte) >= Math.max(r.schritt, (r.bis - r.von) / 40)) { letzte = v; fuehlen('tick'); } };
      k.append(el('label', {}, el('span', {}, r.name, w), e)); voll();
    }
  }
  // ---------- Zettel: Leiste mit zurück, anhalten, weiter und Vorlesen ----------
  const ZEICHEN = { zurueck: '<path d="M15 5l-7 7 7 7"/>', weiter: '<path d="M9 5l7 7-7 7"/>', pause: '<path d="M9 6v12M15 6v12"/>', los: '<path d="M8.5 5.5v13l10-6.5z" fill="currentColor"/>', nochmal: '<path d="M19 12a7 7 0 1 1-2.2-5.1M19 4v4h-4"/>', ton: '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path class="welle" d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/>' }, bildchen = (n) => `<svg viewBox="0 0 24 24">${ZEICHEN[n]}</svg>`;
  function zettelLeiste(ich) {
    const k = $('#regler'), b = (n, t, f) => { const e = el('button', { type: 'button', className: n, innerHTML: bildchen(n), onclick: () => { if (ich !== lauf) return; fuehlen('tipp'); f(); zettelStand(); } }); e.setAttribute('aria-label', t); return e; }, ton = b('ton', 'Vorlesen', () => { KI.profil.stimme = KI.profil.stimme === false; KI.merken(); Zettel.stimmeNeu(); });
    k.hidden = false; k.replaceChildren(el('div', { className: 'schrittleiste' }, b('zurueck', 'Voriger Schritt', () => Zettel.zurueck()), b('los', 'Anhalten', () => Zettel.pausieren()), b('weiter', 'Nächster Schritt', () => Zettel.weiter()), el('span', { textContent: '' }), ton)); zettelStand();
  }
  const zettelHinweis = () => { const q = Zettel.stand(); return q && q.aus && q.i >= q.alle - 1 ? 'Zeile antippen: noch einmal erklären' : q && q.ergebnis && !('laeuft' in body.dataset) ? 'Ergebnis: ' + q.ergebnis : 'Tippen: nächster Schritt'; };
  function zettelStand() {
    const q = Zettel.stand(), L = $('.schrittleiste'); if (!q || !L) return; const laeuft2 = !q.pause && !q.aus, m = L.querySelector('.los'), n = q.aus ? 'nochmal' : laeuft2 ? 'pause' : 'los'; if (m.dataset.n !== n) { m.dataset.n = n; m.innerHTML = bildchen(n); m.setAttribute('aria-label', { nochmal: 'Noch einmal erklären', pause: 'Anhalten', los: 'Weiterlaufen' }[n]); }
    L.querySelector('span').textContent = q.i < 0 ? '' : `Schritt ${q.i + 1}${'laeuft' in body.dataset ? '' : ' von ' + q.alle}`; L.querySelector('.zurueck').disabled = q.i < 1; L.querySelector('.weiter').disabled = q.aus && q.i >= q.alle - 1; L.querySelector('.ton').setAttribute('aria-pressed', KI.profil.stimme !== false);
    const h = $('#hinweis'); if (/^(Tippen: nächster|Zeile antippen|Ergebnis: )/.test(h.textContent)) h.textContent = zettelHinweis(); h.classList.toggle('ergebnis', h.textContent.startsWith('Ergebnis: '));
    if (aktuell && !aktuell.rechnung && !('laeuft' in body.dataset) && aktuell.id.startsWith('k:')) { const zu = !(q.aus && q.i >= q.alle - 1 && $('#quelle').textContent && herkunftText(aktuell)); $('#quelle').hidden = zu; h.hidden = !zu; }   // erst das Ergebnis, am Ende worauf es beruht
  }
  function zettelSchritt(ich, n, q) { if (ich !== lauf) return; $('#satz').replaceChildren(el('span', {}, ...(q.name ? [el('b', { className: 'schrittname', textContent: q.name })] : []), q.info || '')); satzPasst(); if (n) { fuehlen('tick'); Klang.spiele('tipp'); } zettelStand(); }
  { const c = $('#zettel'); let y0 = null, weg2 = 0; c.onpointerdown = (e) => { y0 = e.clientY; weg2 = 0; c.setPointerCapture(e.pointerId); }; c.onpointermove = (e) => { if (y0 === null) return; const d = e.clientY - y0; y0 = e.clientY; weg2 += Math.abs(d); if (weg2 > 8) Zettel.rollen(d); }; c.onpointerup = (e) => { if (y0 === null) return; y0 = null; if (weg2 <= 8) { fuehlen('tipp'); Zettel.tippen(e.clientY - $('#rahmen').getBoundingClientRect().top); zettelStand(); } }; c.onpointercancel = () => { y0 = null; }; }
  document.addEventListener('visibilitychange', () => { if (document.hidden) Rundgang.stumm(); });
  // Mengen haben immer denselben Regler: von allen bis zu einem. Nach dem Aufbau macht die Zeichnung die Reise einmal von selbst.
  function mengeRegler(ich) {
    const k = $('#regler'), e = el('input', { type: 'range', min: 0, max: 1, step: .001, value: 0 }); e.setAttribute('aria-label', 'Hineinzoomen'); k.hidden = false; let alt = 0;
    const setze = () => { const a = +e.value; e.style.setProperty('--voll', a * 100 + '%'); e.parentNode.style.setProperty('--x', `calc(15px + (100% - 30px) * ${a})`); z.mengeZiel(a); };
    k.replaceChildren(el('label', {}, el('span', {}, 'alle', el('b', { textContent: 'einer' })), e)); setze(); let fahrt = 0, zeigt = false; e.addEventListener('pointerdown', () => { zeigt = false; }); mengeStill = () => { if (!zeigt || ich !== lauf) return false; zeigt = false; cancelAnimationFrame(fahrt); e.value = 0; setze(); return true; }; mengeFahrt = () => { if (ruhig()) return; zeigt = true; const t0 = performance.now(), f = (t) => { if (ich !== lauf || !zeigt) return; const u = (t - t0 - 700) / 1000; e.value = u < 0 ? 0 : u < 7 ? (1 - Math.cos(Math.PI * u / 7)) / 2 : u < 9 ? 1 : Math.max(0, 1 - (u - 9) / 2.5); setze(); if (u < 11.6) fahrt = requestAnimationFrame(f); else zeigt = false; }; fahrt = requestAnimationFrame(f); };
    const halt = () => cancelAnimationFrame(fahrt); e.onpointerdown = halt; e.oninput = () => { halt(); setze(); if (Math.abs(e.value - alt) > .025) { alt = +e.value; fuehlen('tick'); } }; mengeSchieben = (d) => { halt(); e.value = +e.value + d; setze(); };
  }
  // Reise: derselbe Regler führt durch die Ebenen. Unter dem Bild steht, wo man gerade ist.
  function reiseRegler(ich, kopf) {
    const k = $('#regler'), S = kopf.stufen, max = S.length - 1, e = el('input', { type: 'range', min: 0, max, step: .001, value: 0 }); e.setAttribute('aria-label', 'Hineinzoomen'); k.hidden = false; let fahrt = 0; const kurz = (t) => t.replace(/^(der|die|das|ein|eine|dein|deine)\s+/i, '');
    const zeigen = () => { const a = e.value / max; e.style.setProperty('--voll', a * 100 + '%'); e.parentNode.style.setProperty('--x', `calc(15px + (100% - 30px) * ${a})`); }, setze = () => { zeigen(); z.reiseZiel(+e.value); }, halt = () => { cancelAnimationFrame(fahrt); fahrt = 0; if (z.reise) z.reise.tempo = 0; };
    k.replaceChildren(el('label', {}, el('span', { className: 'enden' }, kurz(S[0].name), el('span', { textContent: kurz(S[max].name) })), e)); zeigen();
    z.beiStufe = (n, q) => { if (ich !== lauf) return; $('#satz').replaceChildren(el('span', { textContent: q.info || '' })); satzPasst(); if (n || fahrt) { fuehlen('rast'); Klang.spiele(Rundgang.laeuft() ? 'halt' : 'flug'); } }; z.beiRollen = (u) => { if (ich === lauf && !fahrt) { e.value = u; zeigen(); } };
    e.onpointerdown = halt; e.oninput = () => { halt(); setze(); }; mengeSchieben = (d) => { halt(); e.value = +e.value + d * max; setze(); };
    // Von selbst einmal ganz hinein: auf jeder Ebene kurz schauen, dann durch sie hindurch
    mengeFahrt = () => { if (ruhig()) return; const t0 = performance.now(), STAND = 3.1, FLUG = 1.25, f = (t) => { if (ich !== lauf || Rundgang.laeuft()) { halt(); return; } const q = (t - t0) / 1000 - 1.6, i = Math.floor(Math.max(0, q) / (STAND + FLUG)), r = Math.max(0, q) - i * (STAND + FLUG), g = Math.max(0, (r - STAND) / FLUG); const ende = max * (STAND + FLUG) + 4.6, r2 = Math.max(0, q - ende) / (.34 * max); if (i >= max) { if (r2 >= 1) { e.value = 0; setze(); halt(); z.reise.tempo = 0; return; } z.reise.tempo = r2 > 0 ? 6 : 0; e.value = max * (1 - r2 * r2 * (3 - 2 * r2)); setze(); fahrt = requestAnimationFrame(f); return; } /* am Ende in einem Zug zurück bis zum Weltall */ e.value = i + g * g * (3 - 2 * g); setze(); fahrt = requestAnimationFrame(f); }; fahrt = requestAnimationFrame(f); };
  }
  let mengeStill = null, mengeFahrt = null, mengeSchieben = null;
  // Einmal kurz vormachen, dass man hier ziehen kann
  function reglerZeigen(ich) {
    const e = $('#regler input'); if (!e || ruhig() || merker('regler-kennt')) return; const l = e.parentNode; l.style.setProperty('--wink', (e.value - e.min) / (e.max - e.min) > .7 ? '-34px' : '34px'); l.classList.add('winkt'); e.onpointerdown = () => l.classList.remove('winkt');
  }
  // ---------- Fühlen: kurze Impulse nur als Antwort auf den Finger ----------
  const MUSTER = { tick: 6, tipp: 12, rast: 18, puls: [0, 26, 110, 16] }; let zuletzt = 0;
  function fuehlen(art) { if (KI.profil.fuehlen === false) return; const t = performance.now(); if (art === 'tick' && t - zuletzt < 28) return; zuletzt = t; try { if (H && H.fuehlen) H.fuehlen(art); else if (navigator.vibrate && !H) navigator.vibrate(MUSTER[art] || 10); } catch (e) { /* ohne Motor */ } }

  // ---------- Finger auf der Zeichnung ----------
  const F = new Map(), cv = $('#schwarm'); let weg = 0, ab, zoom0;
  const ort = (e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const abstand = () => { const [a, b] = [...F.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
  const graph = () => z.art === 'linie' || z.art === 'funktion';
  function ablesen(p) {
    const X = p[0] - s.mitte[0]; let t;
    if (z.art === 'funktion') t = z.treffer.find((q) => q.kurve); else { let d = 1e9; for (const q of z.treffer) { const e = q.d(X, 0); if (e < d) { d = e; t = q; } } }
    if (t) lupe(t, X);
  }
  // Finger liegen lassen: Dann dreht sich nichts mehr, die Teilchen weichen aus und rieseln zurück. Man spürt jedes Stück Weg.
  // Zweimal tippen oder schütteln: alles zerspringt und findet wieder zusammen
  let tippte = 0; const sprengen = () => { lupeZu(); fuehlen('puls'); Klang.spiele('zerlegen'); if (z.art === 'modell' && !z.kreisel) z.zerlegen(); else { s.knallHalt = false; s.sprengen(1); setTimeout(() => fuehlen('rast'), 1150); } };
  // Das Handy kippen: Man schaut ein Stück um das Motiv herum, wie bei einem Hologramm. Die Ruhelage wandert langsam mit.
  let ruhB = null, ruhG = 0, stoesse = 0, stossUm = 0;
  addEventListener('deviceorientation', (e) => { if (e.beta === null || ruhig() || KI.profil.kippen === false) return; const b = Math.max(-80, Math.min(80, e.beta)), g = Math.max(-80, Math.min(80, e.gamma)); if (ruhB === null) { ruhB = b; ruhG = g; } ruhB += (b - ruhB) * .012; ruhG += (g - ruhG) * .012; s.neigZiel = [Math.max(-1, Math.min(1, (g - ruhG) / 28)), Math.max(-1, Math.min(1, (b - ruhB) / 28))]; });
  addEventListener('devicemotion', (e) => { const a = e.acceleration; if (!a || a.x === null || KI.profil.kippen === false || document.hidden) return; if (Math.hypot(a.x, a.y, a.z) < 17) return; const t = performance.now(); if (t - stossUm > 900) stoesse = 0; if (t - stossUm < 90) return; stossUm = t; if (++stoesse >= 3 && s.fest && !z.reise && s.knallZiel === 0 && s.knall < .05) { stoesse = 0; sprengen(); } });
  let halteUhr = 0, streichelt = false, strecke = 0;
  function streicheln(p, erst) { if (erst) { streichelt = true; strecke = 0; lupeZu(); fuehlen('rast'); } s.finger = [p[0] - s.mitte[0], p[1] - s.mitte[1], s.fest || body.dataset.zustand === 'start' ? 2.6 : 2]; }
  const loslassen = () => { clearTimeout(halteUhr); s.beiSchlag = null; s.finger[2] = 0; const war = streichelt; streichelt = false; return war; };
  cv.onpointerdown = (e) => {
    if (body.dataset.zustand === 'start') takten();   // wer gerade dreht, wird nicht weitergeblättert
    cv.setPointerCapture(e.pointerId); F.set(e.pointerId, ort(e));
    if (F.size === 1) { weg = 0; ab = ort(e); clearTimeout(halteUhr); halteUhr = setTimeout(() => { if (F.size === 1 && weg <= 8 && !graph()) streicheln(ab, true); }, 300); if (s.pulsAn) s.beiSchlag = () => fuehlen('puls'); }
    if (F.size === 2) { zoom0 = z.menge || z.reise ? abstand() : abstand() / s.zoom; weg = 99; }
  };
  cv.onpointermove = (e) => {
    const p = ort(e), v = F.get(e.pointerId); if (!v) return;
    F.set(e.pointerId, p);
    if (F.size === 2 && (z.menge || z.reise)) { const q = abstand(); mengeSchieben(Math.log(q / zoom0) / Math.log(z.reise ? 4 : 3) / (z.menge || z.reise).max); zoom0 = q; return; }
    if (F.size === 2) { z.zoomZiel = 0; if (z.art === 'modell') s.zoom = Math.max(.7, Math.min(3, abstand() / zoom0)); return; }
    weg += Math.hypot(p[0] - v[0], p[1] - v[1]); if (streichelt) { streicheln(p); strecke += Math.hypot(p[0] - v[0], p[1] - v[1]); if (strecke > 9) { strecke = 0; if (body.dataset.zustand === 'start' || z.art !== 'modell' || z.treffen(...p)) fuehlen('tick'); } return; } if (weg <= 8) return;
    if (body.dataset.zustand === 'antwort' && graph()) { ablesen(p); return; }
    if (s.fokus) lupeZu();
    if (z.art === 'modell' || z.reise || body.dataset.zustand === 'start') { if (body.dataset.zustand === 'start') clearInterval(takt); /* wer dreht, will dieses Bild behalten */ const halt = body.dataset.zustand === 'start' && start[idx].bild.halt;
      if (halt) {   // Motive ohne Rückseite: weicher Anschlag, je weiter, desto schwerer
        const zieh = (alt, d, max) => Math.max(-max, Math.min(max, alt + d * (alt * d > 0 ? Math.pow(1 - Math.abs(alt) / max, 1.5) : 1))); s.drehX = zieh(s.drehX, (p[0] - v[0]) * .009, halt[0]); s.drehY = zieh(s.drehY, (v[1] - p[1]) * .007, halt[1]);
      } else { s.drehX += (p[0] - v[0]) * .009; s.drehY = Math.max(-.6, Math.min(.6, s.drehY - (p[1] - v[1]) * .007)); } }
    else s.finger = [p[0] - s.mitte[0], p[1] - s.mitte[1], 1];
  };
  cv.onpointercancel = (e) => { F.delete(e.pointerId); loslassen(); };
  cv.onpointerup = (e) => {
    const p = ort(e), war = F.delete(e.pointerId); if (loslassen()) return; if (!war || F.size) return;
    if (body.dataset.zustand === 'start') {
      if (weg < 8 && p[1] > 66) fragen(start[idx]);   // Ziehen dreht nur, geblättert wird über Text, Pfeile und Punkte
      return;
    }
    if (weg >= 8 || body.dataset.zustand !== 'antwort') return;
    const jetzt = performance.now(); if (jetzt - tippte < 330 && s.fest) { tippte = 0; if (z.reise) { mengeSchieben(1 / z.reise.max); fuehlen('rast'); } else sprengen(); return; } tippte = jetzt;
    const t = z.treffen(...p); if (!t) { lupeZu(); return; }
    fuehlen('tipp'); Klang.spiele('tipp'); lupe(t, p[0] - s.mitte[0], p[1] - s.mitte[1]);
  };

  // Seite für geteilte Links: nur die Zeichnung, keine Eingabe. Quellen stehen als Text da, nicht als Verweis, denn der Link kann von jedem kommen.
  async function schau() {
    let a = null; try { a = await Weiter.auspacken(location.hash.slice(1)); } catch (e) { /* kaputter Link */ }
    if (!a) { welt('galaxie'); zustand('antwort'); $('#satz').textContent = 'Dieser Link ist unvollständig. Bitte lass ihn dir noch einmal schicken.'; $('.reihe').style.visibility = 'hidden'; return; }
    document.title = a.frage; $('#nochmal').onclick = () => fragen(a, { merken: false }); $('#mehr').onclick = () => { const f = [...new Set(a.plan.map(([, q]) => q.vorlage && q.vorlage.id).filter(Boolean))]; blatt('Mehr dazu', ...[...(a.uebrig || []), ...(a.mehr.text || '').split('\n')].filter(Boolean).map((t) => el('p', { textContent: t })), ...(a.mehr.quelle ? [el('p', { className: 'klein', textContent: 'Genannte Quelle: ' + a.mehr.quelle[0] })] : []), ...(f.length ? [el('p', { className: 'klein' }, '3D-Form: ', ...f.flatMap((id, i) => [i ? ' · ' : '', formQuelle(id)]))] : []), el('p', { className: 'klein', textContent: 'Von einer KI gezeichnet und geschrieben, kann Fehler enthalten. Geteilt von einer Person, die BitDraw benutzt.' })); };
    fragen(a, { merken: false });
  }

  // ---------- Auftakt: Beim Öffnen schreibt der Schwarm den Namen und fließt dann ins erste Bild ----------
  async function auftakt() {
    const ich = lauf; welt(start[0].welt); s.mitte = [s.W / 2, 44 + (oben($('#start')) - 50) / 2]; s.ruheZiel = 1; body.dataset.auftakt = ''; z.auftakt(); let vorbei = false; const weiter = () => { if (vorbei) return; vorbei = true; delete body.dataset.auftakt; body.dataset.herein = ''; setTimeout(() => delete body.dataset.herein, 1500); if (ich === lauf && body.dataset.zustand === 'start') { zeige(0); takten(); } };
    addEventListener('pointerdown', weiter, { once: true }); const ab = performance.now(); while (!vorbei && (s.zeit < 1.9) && performance.now() - ab < 3500) await warte(40); weiter();
  }

  // ---------- Los ----------
  let zaeh = 0, gutGelaufen = 0; const drosseln = () => {
    if (s.fest && s.schatten && merker('schatten') === 'versuch' && bilder > 8 && ++gutGelaufen >= 3) halte('schatten', 'gut');   // drei zähe Sekunden hintereinander: eine Stufe sparsamer, und das merkt sich die App
    const sehr = bilder < 13; zaeh = s.fest && !document.hidden && bilder < 34 ? zaeh + 1 : 0; if (zaeh < (sehr ? 1 : 3) || s.stufe > 1 || window.TAKT_MAX) return; zaeh = 0; s.stufe = sehr ? 2 : s.stufe + 1; s.groesse(); try { localStorage.setItem('stufe', s.stufe); } catch (e) { /* Speicher gesperrt */ }
  };
  let alt = 0, bereit = false, geprueft = 0, gezaehlt = 0, seit = 0;
  zugangNeu();
  const bild = (t) => {
    requestAnimationFrame(bild); gezaehlt++; if (t - seit > 1000) { bilder = Math.round(gezaehlt * 1000 / (t - seit)); gezaehlt = 0; seit = t; drosseln(); }
    if (!document.hidden && !filmt) { farbTakt(Math.min(.1, (t - alt) / 1000 || 0)); z.reglerTakt(Math.min(.1, (t - alt) / 1000 || 0)); if (schwenk) { const w = Math.min(1, (t - alt) / 180); s.scharf = s.scharf.map((v, i) => v + (schwenk[i] - v) * w); if (Math.hypot(...s.scharf.map((v, i) => v - schwenk[i])) < .5) schwenk = null; } s.bild(Math.min(window.TAKT_MAX || .2, (t - alt) / 1000 || 0)); Zettel.bild(Math.min(.1, (t - alt) / 1000 || 0)); if (z.labels && z.labels.length && t - geprueft > 180) { geprueft = t; z.labelsPruefen(); } }
    alt = t;
  };
  // Manche Handys nehmen der App die Grafik weg, wenn eine andere sie braucht. Dann einmal neu aufsetzen und dieselbe Antwort wieder zeigen; eine laufende Antwort darf erst fertig werden.
  cv.addEventListener('webglcontextlost', async (e) => {
    e.preventDefault(); const ab = performance.now(); while ('laeuft' in body.dataset && performance.now() - ab < 9e4) await warte(200); while (document.hidden) await warte(300);
    const jetzt = Date.now(), alt2 = +sessionStorage.getItem('grafik-zeit') || 0; if (jetzt - alt2 < 2e4) halte('stufe', 2); sessionStorage.setItem('grafik-zeit', jetzt); sessionStorage.setItem('grafik-weg', aktuell ? aktuell.id : ''); await warte(300); location.reload();
  });
  { let voll = innerHeight; const t = () => { if (document.activeElement !== feld) voll = Math.max(innerHeight, voll * (innerWidth === s.W ? 1 : 0)); body.toggleAttribute('data-tastatur', document.activeElement === feld && innerHeight < voll * .8); }; addEventListener('resize', t); feld.addEventListener('blur', () => setTimeout(t, 60)); }
  let ruheUhr = 0; new ResizeObserver(() => {
    if (!bereit || (cv.clientWidth === s.W && (cv.clientHeight === s.H || document.activeElement === feld))) { if (bereit && document.activeElement === feld) cv.style.height = s.H + 'px'; return; }
    if ('laeuft' in body.dataset) { neuGross = true; return; }   // eine laufende Antwort nie abreißen
    // Die Tastatur ändert beim Auf- und Zugehen nur die Höhe, und das in vielen kleinen Schritten: erst zeichnen, wenn Ruhe ist, und nur, wenn danach wirklich etwas anders ist
    clearTimeout(ruheUhr); if (cv.clientWidth === s.W) { ruheUhr = setTimeout(() => { if (cv.clientHeight !== s.H && document.activeElement !== feld) { if ('laeuft' in body.dataset) neuGross = true; else { s.groesse(); neuZeichnen(); } } }, 420); return; }
    s.groesse(); neuZeichnen();
  }).observe(cv);
  feld.addEventListener('blur', () => { cv.style.height = ''; });   // Tastatur staucht die Zeichnung nicht
  Promise.all([300, 400, 800].map((g) => document.fonts.load(`${g} 20px Overpass`))).then(() => {
    s.groesse(); bereit = true; requestAnimationFrame(bild); if (document.documentElement.dataset.schau !== undefined) { schau(); return; } const weg0 = sessionStorage.getItem('grafik-weg'); sessionStorage.removeItem('grafik-weg'); if (weg0 !== null) { zeige(0); const f = finde(weg0); if (f) fragen(f, { merken: false, sofort: true }); else takten(); return; } const q0 = location.search; if (ruhig() || /thema|antwort|reihe|ohneauftakt/.test(q0)) { zeige(0); takten(); } else auftakt();
    // Für die Entwicklung: ?thema=herz zeigt die Startseite des Themas, ?antwort=herz gleich die Antwort
    const q = new URLSearchParams(location.search), t = start.findIndex((a) => a.id === q.get('thema')), f = finde(q.get('antwort'));
    if (t >= 0) { zeige(t); clearInterval(takt); } if (f) fragen(f, { sofort: q.has('sofort') });
  });
  window.APP = { s, z, fragen, zeige, finde, aktuell: () => aktuell };
})();
