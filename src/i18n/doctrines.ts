import type { DoctrineId } from '../data/rts/doctrines';
import { gameText } from './minigame-text';

// The doctrines' names and what they do (doc 234), and the picker's own words.

type Key = DoctrineId | `${DoctrineId}.does` | 'title' | 'button' | 'none' | 'none.does' | 'needs' | 'opened' | 'hint';

export const DOCTRINE_TEXT = gameText<Key>({
  title: 'DOCTRINE', button: 'DOCTRINE: {name}', none: 'None', 'none.does': 'By the book. There is no book.', needs: '{n}★',
  opened: 'New doctrine: {name}', hint: 'One goes on a mission. A mission in progress keeps the one it started with.',
  quartermaster: 'Blind-Eye Quartermaster', 'quartermaster.does': '+{n} minerals at the start. Do not ask.',
  oldHands: 'Old Hands', 'oldHands.does': 'One more rifle squad at the start, already Seasoned.',
  convoy: 'Fuel Convoy', 'convoy.does': '+{n} fuel at the start.',
  sandbags: 'Sandbag Diploma', 'sandbags.does': 'Engineers build {n} % faster.',
  stretcher: 'Stretcher Drill', 'stretcher.does': 'Healers heal {n} % more; refilling a squad costs half.',
  training: 'Short Basic Training', 'training.does': 'The barracks trains {n} % faster. What was cut, nobody says.',
  paper: 'Paper Reconnaissance', 'paper.does': 'The enemy\u2019s main base is on the map from the start.',
  scrap: 'Scrap Contract', 'scrap.does': '{n} % of a lost unit\u2019s minerals comes back.',
}, {
  title: 'DOKTRIN', button: 'DOKTRIN: {name}', none: 'Keine', 'none.does': 'Nach Vorschrift. Es gibt keine Vorschrift.', needs: '{n}★',
  opened: 'Neue Doktrin: {name}', hint: 'Eine geht mit in die Mission. Eine laufende Mission behält die, mit der sie begann.',
  quartermaster: 'Blinder Quartiermeister', 'quartermaster.does': '+{n} Mineralien zu Beginn. Nicht nachfragen.',
  oldHands: 'Alte Hasen', 'oldHands.does': 'Ein Schützentrupp mehr zu Beginn, schon Erfahren.',
  convoy: 'Tankkonvoi', 'convoy.does': '+{n} Treibstoff zu Beginn.',
  sandbags: 'Sandsack-Diplom', 'sandbags.does': 'Pioniere bauen {n} % schneller.',
  stretcher: 'Tragendrill', 'stretcher.does': 'Heiler heilen {n} % mehr; einen Trupp aufzufüllen kostet die Hälfte.',
  training: 'Kurze Grundausbildung', 'training.does': 'Die Kaserne bildet {n} % schneller aus. Was fehlt, sagt keiner.',
  paper: 'Papieraufklärung', 'paper.does': 'Die Hauptbasis des Gegners ist von Anfang an auf der Karte.',
  scrap: 'Schrottvertrag', 'scrap.does': '{n} % der Mineralien einer verlorenen Einheit kommen zurück.',
});
