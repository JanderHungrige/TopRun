import { gameText } from './minigame-text';

// What the troops answer when they are picked or sent (doc 233), a line over their heads now and then: two for each
// kind, and a pool for each world. The desert's are cheerful and dim; the jungle's have stopped believing the brochure.

const EN = {
  crawler1: 'Is that dirt or money?', crawler2: 'Beep means yes.',
  engineer1: 'Plans? We have a hammer.', engineer2: 'It held at the academy.',
  rifleman1: 'Squad ready. Mostly.', rifleman2: 'Safety off. Which one is the safety?',
  rocket1: 'Stand behind us. No, not there.', rocket2: 'One tube, big opinion.',
  medic1: 'Walk it off. If you can.', medic2: 'Who still owes me a bandage?',
  sniper1: 'I saw you before you called.', sniper2: 'Quiet, please.',
  flamer1: 'Bit cold in here, no?', flamer2: 'Marshmallows are extra.',
  mortar1: 'Coming down somewhere.', mortar2: 'Fingers in your ears.',
  commando1: 'I work better without orders.', commando2: 'You never saw me.',
  tank1: 'Rolling. Mind your toes.', tank2: 'Smells of diesel and lunch.',
  artillery1: 'Give me a number. Any number.', artillery2: 'We fired already, it just takes a while.',
  buggy1: 'Brakes are for tanks!', buggy2: 'Seat belts on? What seat belts?',
  ambulance1: 'Lie down, it is cheaper.', ambulance2: 'The siren is just for morale.',
  carrier1: 'All aboard. No refunds.', carrier2: 'Room for one more if you breathe out.',
  flakTank1: 'Look up. Then duck.', flakTank2: 'Sky is closed today.',
  minelayer1: 'Do not walk where I walked.', minelayer2: 'Nine laid. Or was it ten?',
  stomper1: 'Left. Right. Left. Sorry about the fence.', stomper2: 'The knees do that.',
  gunship1: 'Weather is fine up here.', gunship2: 'Keep your heads down there.',
  lifter1: 'Seats in the upright position.', lifter2: 'Landing is the easy part. Once.',
  strafer1: 'One pass. Do not blink.', strafer2: 'Already gone.',
  desert1: 'The brochure said beach.', desert2: 'I got my own plot, you know. Sand, mostly.', desert3: 'For New Promise!',
  desert4: 'They said it is a dry heat.', desert5: 'Smile, the reel is filming!', desert6: 'Orders are orders. Good ones, even!',
  jungle1: 'My boots have grown something.', jungle2: 'Sure. Why not. Mud again.', jungle3: 'It rained on the leaflet, too.',
  jungle4: 'Did they live here before us?', jungle5: 'Going. Nobody asks where.', jungle6: 'Tell them I liked it. The reel wants that.',
} as const;

export type BarkText = keyof typeof EN;

const DE: Readonly<Record<BarkText, string>> = {
  crawler1: 'Ist das Dreck oder Geld?', crawler2: 'Piep heißt ja.',
  engineer1: 'Pläne? Wir haben einen Hammer.', engineer2: 'In der Ausbildung hat es gehalten.',
  rifleman1: 'Trupp bereit. Größtenteils.', rifleman2: 'Entsichert. Welcher Hebel war das?',
  rocket1: 'Hinter uns stellen. Nein, nicht da.', rocket2: 'Ein Rohr, klare Meinung.',
  medic1: 'Lauf es dir raus. Falls du kannst.', medic2: 'Wer schuldet mir noch einen Verband?',
  sniper1: 'Ich hab dich schon vor dem Funkspruch gesehen.', sniper2: 'Ruhe, bitte.',
  flamer1: 'Ganz schön frisch hier, oder?', flamer2: 'Stockbrot kostet extra.',
  mortar1: 'Kommt irgendwo runter.', mortar2: 'Finger in die Ohren.',
  commando1: 'Ohne Befehle arbeite ich besser.', commando2: 'Ihr habt mich nie gesehen.',
  tank1: 'Rollen an. Füße weg.', tank2: 'Riecht nach Diesel und Mittagessen.',
  artillery1: 'Sag eine Zahl. Irgendeine.', artillery2: 'Schon geschossen, dauert nur ein bisschen.',
  buggy1: 'Bremsen sind was für Panzer!', buggy2: 'Angeschnallt? Womit denn?',
  ambulance1: 'Leg dich hin, ist billiger.', ambulance2: 'Die Sirene ist nur für die Moral.',
  carrier1: 'Alles einsteigen. Kein Umtausch.', carrier2: 'Einer passt noch, wenn alle ausatmen.',
  flakTank1: 'Nach oben schauen. Dann ducken.', flakTank2: 'Der Himmel hat heute zu.',
  minelayer1: 'Geh nicht da lang, wo ich war.', minelayer2: 'Neun gelegt. Oder waren es zehn?',
  stomper1: 'Links. Rechts. Links. Tut mir leid um den Zaun.', stomper2: 'Das machen die Knie immer.',
  gunship1: 'Hier oben ist das Wetter schön.', gunship2: 'Köpfe runter da unten.',
  lifter1: 'Sitze bitte senkrecht stellen.', lifter2: 'Landen ist leicht. Einmal.',
  strafer1: 'Ein Anflug. Nicht blinzeln.', strafer2: 'Schon wieder weg.',
  desert1: 'Im Prospekt stand Strand.', desert2: 'Ich hab ein eigenes Grundstück. Vor allem Sand.', desert3: 'Für Neu-Verheißung!',
  desert4: 'Ist ja eine trockene Hitze.', desert5: 'Lächeln, die Rundschau filmt!', desert6: 'Befehl ist Befehl. Sogar ein guter!',
  jungle1: 'In meinen Stiefeln wächst was.', jungle2: 'Klar. Warum nicht. Wieder Matsch.', jungle3: 'Aufs Flugblatt hat es auch geregnet.',
  jungle4: 'Haben die hier vor uns gewohnt?', jungle5: 'Gehen schon. Fragt ja keiner, wohin.', jungle6: 'Sagt, mir gefällt es. Die Rundschau will das so.',
};

export const BARKS = gameText<BarkText>(EN, DE);
