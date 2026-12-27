import type { UI_EN_RTS } from './ui-en-rts';

// Ground Command UI strings in German (docs 121+); same {placeholders} as English. Nested in ui-de-steppe.ts.
export const UI_DE_RTS: Readonly<Record<keyof typeof UI_EN_RTS, string>> = {
  'rts.lab.title': 'GROUND COMMAND — LOOK-TEST',
  'rts.lab.help': 'Panzer antippen, dann den Boden · ziehen zum Schieben · Pinch oder Mausrad zum Zoomen',
  'rts.lab.all': 'ALLE PANZER',
  'rts.lab.stress': '300 PANZER',
  'rts.lab.stressOff': '300 ENTFERNEN',
  'rts.lab.meter': '{fps} fps · Update {upd} ms · Zeichnen {draw} ms · {n} Panzer',
  'rts.lab.loading': 'Lade die Blender-Grafik …',
  'rts.lab.camo': 'TARNUNG: {name}',
  'rts.lab.wear': 'ZUSTAND: {name}',
  'rts.lab.wearPick': 'ZUSTAND: Panzer wählen',
  'rts.camo.desert': 'WÜSTE',
  'rts.camo.jungle': 'DSCHUNGEL',
  'rts.camo.steppe': 'STEPPE',
  'rts.camo.winter': 'WINTER',
  'rts.camo.urban': 'STADT',
  'rts.camo.olive': 'OLIV',
  'rts.camo.sand': 'SAND',
  'rts.wear.0': 'Neu',
  'rts.wear.1': 'Mittel',
  'rts.wear.2': 'Erfahren',
  'rts.wear.3': 'Veteran',
  'rts.wear.4': 'Heruntergekommen',
};
