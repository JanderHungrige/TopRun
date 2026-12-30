import { gameText } from './minigame-text';

// The words of the picture quality (doc 235): the MENU's switch and the offer after a match that broke off.

type Key = 'label' | 'full' | 'reduced' | 'title' | 'line' | 'more' | 'take' | 'keep' | 'hint';

export const PICTURE_TEXT = gameText<Key>({
  label: 'PICTURES', full: 'FULL', reduced: 'REDUCED',
  title: 'The last match broke off',
  line: 'This device may have run out of memory.',
  more: 'Reduced pictures need a quarter of it. They look a little softer; the game stays the same.',
  take: 'REDUCED PICTURES', keep: 'KEEP FULL',
  hint: 'You can switch at any time in a match\u2019s MENU.',
}, {
  label: 'BILDER', full: 'VOLL', reduced: 'REDUZIERT',
  title: 'Die letzte Partie ist abgebrochen',
  line: 'Vielleicht war auf diesem Gerät der Speicher knapp.',
  more: 'Reduzierte Bilder brauchen nur ein Viertel davon. Sie sind etwas weicher, das Spiel bleibt gleich.',
  take: 'REDUZIERTE BILDER', keep: 'VOLL LASSEN',
  hint: 'Umstellen geht jederzeit im MENÜ einer Partie.',
});
