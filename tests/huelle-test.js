// Spielt im Browser die Android-Hülle nach. Nur der Testserver bindet diese Datei ein.
// ?zugang tut so, als wäre ein Schlüssel eingerichtet. Echte Schlüssel gehören hier nicht hinein.
(() => {
  const L = localStorage, laufend = new Map();
  const echt = window.matchMedia.bind(window);
  if (new URLSearchParams(location.search).has('bewegt')) {   // auch dann bewegt, wenn das System Ruhe verlangt
    window.matchMedia = (q) => (/reduced-motion/.test(q) ? { matches: false, media: q, addEventListener() {}, removeEventListener() {} } : echt(q));
  }
  if (new URLSearchParams(location.search).has('zugang')) L.setItem('test-zugang', 'TEST');

  // Zeichnet eine gespeicherte Antwort sofort fertig: await probe('elefant')
  window.probe = async (name) => {
    const text = await (await fetch(`/__proben/${name}.jsonl`)).text();
    KI.attrappe = (koerper, rein) => {
      rein({ type: 'content_block_delta', delta: { type: 'text_delta', text } });
      rein({ type: 'message_delta', delta: { stop_reason: 'end_turn' }, usage: {} });
      rein({ type: 'message_stop' });
    };
    await APP.fragen({ id: 'k:' + name, frage: name, worte: [], strom: true, vorher: [] }, { merken: false, sofort: true });
    KI.attrappe = null;
    for (let i = 0; i < 60; i++) APP.s.bild(.1);
  };

  const hinweis = (text) => alert(`${text}\n\n(Nachgespielt: Das gibt es nur in der Android-App.)`);
  window.Huelle = {
    version: () => 'Test',
    farbe() {},
    schluesselDa: () => !!L.getItem('test-zugang'),
    schluesselEnde: () => L.getItem('test-zugang') || '',
    schluesselWeg() { L.removeItem('test-zugang'); vomZugang('Der Schlüssel ist von diesem Handy gelöscht.'); },
    schluesselFragen: () => hinweis('Hier würdest du deinen API-Schlüssel eingeben.'),
    sprechen: () => hinweis('Hier würde die Spracheingabe starten.'),
    teilen: () => hinweis('Hier würde sich das Teilen-Menü öffnen.'),
    teilenText: () => hinweis('Hier würde sich das Teilen-Menü mit dem Link öffnen.'),
    foto: () => hinweis('Hier würde sich die Kamera oder die Galerie öffnen.'),
    fuehlen() {},
    updateInstallieren() {},
    updateSuchen: () => setTimeout(() => vomUpdate({ stand: 'aktuell', name: '', neu: [] }), 600),
    async kiStart(id, koerper) {
      const ab = new AbortController(); laufend.set(id, ab);
      try {
        const antwort = await fetch('/__antwort', { method: 'POST', body: koerper, signal: ab.signal });
        const leser = antwort.body.pipeThrough(new TextDecoderStream()).getReader();
        let rest = '';
        for (;;) {
          const { value, done } = await leser.read(); if (done) break;
          const zeilen = (rest + value).split('\n'); rest = zeilen.pop();
          for (const z of zeilen) if (z) KI.ereignis(id, JSON.parse(z));
        }
        KI.ereignis(id, { type: 'zu' });
      } catch (e) { if (!ab.signal.aborted) KI.ereignis(id, { type: 'fehler', status: 0, error: {} }); } finally { laufend.delete(id); }
    },
    kiStopp(id) { const a = laufend.get(id); if (a) a.abort(); },
  };
})();
