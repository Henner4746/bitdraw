/* Beispiel für den Rechenzettel: eine Textaufgabe mit Skizze */
window.ANTWORTEN.push({
  id: 'zettel', worte: ['leiter', 'textaufgabe', 'rechenweg', 'pythagoras rechnen'], zeile: 'Mathe, Schritt für Schritt erklärt.', frage: 'Wie hoch reicht eine 5 m lange Leiter?', welt: 'galaxie', bild: { wie: 'dreieck', breit: 1, hoch: .9 },
  plan: [
    [10, { kopf: { ki: true, art: 'zettel', titel: 'Die Leiter an der Wand', raum: [-0.6, -0.5, 4, 4.5] }, welt: 'galaxie' }],
    [10, { schritt: { name: 'Skizze', info: 'Die Leiter ist 5 Meter lang. Unten steht sie 3 Meter von der Wand weg. Gesucht ist die Höhe h.', malt: [{ linie: [[0, 0], [3, 0]], text: '3 m' }, { linie: [[0, 0], [0, 4]], text: 'h', ton: 1 }, { linie: [[3, 0], [0, 4]], text: '5 m', ton: 2 }, { winkel: [0, 0, 0, 90], ton: 5 }] } }],
    [10, { schritt: { name: 'Pythagoras', info: 'Wand und Boden stehen im rechten Winkel. Deshalb gilt der Satz des Pythagoras: Die beiden kurzen Seiten im Quadrat ergeben zusammen die lange Seite im Quadrat.', satz: [{ hoch: [{ t: 'h', ton: 1 }, '2'] }, '+', { hoch: ['3', '2'] }, '=', { hoch: ['5', '2'] }], klar: 'h² + 3² = 5²' } }],
    [10, { schritt: { name: 'Quadrate ausrechnen', info: '3 mal 3 ist 9, und 5 mal 5 ist 25. Die 9 soll links weg, also ziehen wir sie gleich auf beiden Seiten ab.', satz: [{ hoch: [{ t: 'h', ton: 1 }, '2'] }, '+', '9', '=', '25'], rand: ['− 9'], klar: 'h² + 9 = 25' } }],
    [10, { schritt: { name: 'h² steht allein', info: '25 minus 9 ist 16. Jetzt fehlt noch die Wurzel: Welche Zahl mal sich selbst ergibt 16?', satz: [{ hoch: [{ t: 'h', ton: 1 }, '2'] }, '=', '16'], rand: ['√'], klar: 'h² = 16' } }],
    [10, { schritt: { name: 'Ergebnis', info: '4 mal 4 ist 16. Eine Höhe kann nicht negativ sein, also reicht die Leiter 4 Meter hoch.', satz: [{ t: 'h', ton: 1 }, '=', '4 m'], klar: 'h = 4 m', gross: true } }],
  ],
  mehr: { text: 'Der Satz des Pythagoras gilt nur in Dreiecken mit einem rechten Winkel. Die Seiten 3, 4 und 5 sind ein bekanntes Beispiel, bei dem alles glatt aufgeht. In echt sollte eine Leiter steiler stehen als hier, damit sie nicht wegrutscht.', kopf: 'Rechenweg', werte: [['Pythagoras', 'h² + 3² = 5²'], ['Quadrate', 'h² + 9 = 25'], ['Minus 9', 'h² = 16'], ['Wurzel', 'h = 4 m']] },
  weiterFrage: 'Wie steil darf eine Leiter stehen?',
});
