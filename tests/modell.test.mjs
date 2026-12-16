// Baut viele zufällige Körper und prüft, dass nie ungültige Zahlen zum Motor gehen.
import fs from 'node:fs'; import vm from 'node:vm'; import { fileURLToPath } from 'node:url';
class Zeichner { koerper() {} strom() {} breite(t) { return t.length * 8; } ton() { return [1, 1, 1]; } farbeOder() { return [0, 0, 0]; } text() {} }
const q = fs.readFileSync(fileURLToPath(new URL('../app/zeichner.js', import.meta.url)), 'utf8'), pfad = q.slice(q.indexOf('    pfad(pts, n)'), q.indexOf('    drinnen(')); Zeichner.prototype.pfad = eval('({' + pfad + '})').pfad;
vm.runInNewContext(fs.readFileSync(fileURLToPath(new URL('../app/modell.js', import.meta.url)), 'utf8'), { window: { Zeichner }, Math, matchMedia: () => ({ matches: false }) });
const z = new Zeichner(); let schlecht = 0, anzahl = 0; const zuf = (a, b) => a + Math.random() * (b - a), drei = (a, b) => [zuf(a, b), zuf(a, b), zuf(a, b)];
for (let i = 0; i < 1500; i++) {
  z.k = { ki: true, art: 'modell', breit: zuf(.3, 2), hoch: zuf(.3, 2) }; z.art = 'modell'; z.r = zuf(150, 200); z.o = -150; z.u = zuf(60, 220); z.treffer = [];
  z.s = { naechste: 1, grund: [0, 0, 0], frei: { length: Math.floor(zuf(0, 60000)) }, mitte: [0, 0], zoom: 1, R: [1, 0, 0, 0, 1, 0, 0, 0, 1], linien: new Float32Array(56), texte: new Float32Array(42), schirm: (x, y, z) => [x, y, z], teil(P, o) { anzahl++; let falsch = P.length % 11 !== 0; for (const v of P) if (!Number.isFinite(v)) falsch = true; if (o.reihe) for (let j = 0; j < P.length; j += 11) if (!Number.isFinite(o.reihe(P, j, 0))) falsch = true; if (falsch) { schlecht++; if (schlecht < 6) console.log('UNGÜLTIG', JSON.stringify(letzter)); } } };
  z.festAnfang(); const form = ['kugel', 'zylinder', 'kegel', 'kasten', 'rohr', 'reifen', 'ring', 'figur', 'zahnrad'][i % 9];
  var letzter = { form, zaehne: 5 + i % 40, loch: (i % 9) / 10, ton: 0, name: 'x', label: i % 3 ? 'Teil' : '', glas: i % 4 === 0, achse: [undefined, 'x', 'z'][i % 3], pos: drei(-1, 1), dreh: zuf(-3, 3), oben: i % 2 ? zuf(0, .95) : undefined, baender: i % 5 ? 0 : 9, kipp: zuf(-1, 1), r: form === 'rohr' ? zuf(.004, .5) : form === 'ring' || form === 'reifen' ? [zuf(0, 1), zuf(.01, 1.5)] : drei(.01, 1.5), pfad: [drei(-1, 1), drei(-1, 1), drei(-1, 1)], knochen: [[[...drei(-1, 1), zuf(.01, .3)], [...drei(-1, 1), zuf(.01, .3)], [...drei(-1, 1), zuf(.01, .3)]], [[0, 0, 0, .1], [0, 0, 0, .1]]] };
  if (form === 'rohr' && i % 2) letzter.pfad = [letzter.pfad[0], letzter.pfad[0]];   // Rohr ohne Länge
  z.koerper(letzter);
}
console.log(`${anzahl} Teile geprüft, ${schlecht} mit ungültigen Zahlen`); process.exit(schlecht ? 1 : 0);
