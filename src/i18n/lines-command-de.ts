import type { COMMAND_LINES_EN } from './lines-command-en';

// The COMMAND campaign's radio in German (doc 176); same {placeholders} as English.
export const COMMAND_LINES_DE: Readonly<Record<keyof typeof COMMAND_LINES_EN, readonly string[]>> = {
  'cmd.open.adm': ['{callsign}, die Flotte hat eine Bodentruppe auf der Wüstenwelt abgesetzt. Alien-Banden überfallen dort unsere Außenposten. Ich brauche jemanden, der am Boden das Kommando übernimmt – dich.'],
  'cmd.open.major': ['Major Brennan, Bodentruppen. Das hier ist dein Gefechtsstand. Sag mir, wie hart du es willst, dann fangen wir klein an: eine Basis im Sand.'],
  'cmd.go.c1m1': ['Willkommen im Sand, {callsign}. Zuerst die Pioniere: ein Kraftwerk, dann eine Kaserne. Ich bin am Funk.'],
  'cmd.go.c1m2': ['Ortega hier. Sie kommen durch die zwei Lücken im Kamm. Mauert sie zu, MG-Nester hinter die Sandsäcke – und Kopf runter.'],
  'cmd.go.c1m3': ['Treibstoffquellen gleich bei der Basis, {callsign}. Pumpen drauf, dann das Fahrzeugdepot. Panzer fahren nicht mit Hoffnung.'],
  'cmd.go.c1m4': ['Ihr Heimatgebiet. Achte oben auf den Kriegsschrei-Balken – ist er voll, stürmen sie. Triff die Rädelsführer, dann verstummt der Schrei.'],
  'cmd.go.c1m5': ['Vor uns die Salzebene. Diese Schilde heilen sich, wenn man sie verschnaufen lässt. Schick den Buggy voraus und leuchte sie mit einer Leuchtrakete aus.'],
  'cmd.go.c1m6': ['Jetzt gilt es, {callsign}. Das Tor hinter ihren Linien holt ihre Gefallenen zurück. Reiß es ein, dann ist es vorbei.'],
  'cmd.goal': ['Ziel erreicht. Weiter zum nächsten.', 'Eins weniger auf der Liste. Weiter so.', 'Gute Arbeit – nächstes Ziel.'],
  'cmd.contact': ['Feindkontakt! Gegner nahe der Basis.', 'Feinde rücken auf die Basis vor – Trupps nach vorn!'],
  'cmd.hq': ['Das Hauptquartier steckt schwer ein! Zieht etwas zurück!', 'HQ unter schwerem Beschuss – verteidigt es, sonst verlieren wir die Basis!'],
  'cmd.half': ['Die Hälfte ist geschafft. Noch {min} Minuten, dann kommt der Konvoi.'],
  'cmd.last': ['Noch eine Minute! Der Konvoi ist in Sicht – haltet durch!'],
  'cmd.ringleader': ['Bei dem Rudel läuft ein Rädelsführer mit. Schaltet ihn aus, dann bricht der Kriegsschrei ein.'],
  'cmd.won': ['Mission erfüllt, {callsign}! Starke Arbeit.', 'Das ist ein Sieg, {callsign}. Bring alle heim.'],
  'cmd.lost': ['Wir haben die Basis verloren. Sammeln, {callsign} – wir versuchen es noch mal.', 'Rückzug, {callsign}! Wir kommen wieder, und besser vorbereitet.'],
  'cmd.back': ['Willkommen zurück, {callsign}. Der Kampf geht weiter, wo du aufgehört hast.'],
};
