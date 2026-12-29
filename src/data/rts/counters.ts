import type { UnitKind } from './match-kinds';

// The designed counters (doc 153): which kind beats which at equal value, how hard, and why. A soft counter wins at
// equal value but loses to twice the money (under 2:1 cost efficiency, the research report's rule); a hard counter
// still wins against twice the money. The fight lab checks both (tests/unit/rts-counters.test.ts). Pairs where one
// side cannot hit the other at all (a flier against ground-only guns) are hard by rule and need no entry.

export type CounterKind = 'soft' | 'hard';

export interface Counter {
  winner: UnitKind;
  loser: UnitKind;
  kind: CounterKind;
  reason: string;
}

const soft = (winner: UnitKind, loser: UnitKind, reason: string): Counter => ({ winner, loser, kind: 'soft', reason });
const hard = (winner: UnitKind, loser: UnitKind, reason: string): Counter => ({ winner, loser, kind: 'hard', reason });

export const COUNTERS: readonly Counter[] = [
  soft('rocket', 'tank', "rockets' bonus against large bodies, and they outrange its gun"),
  soft('rocket', 'brute', 'rockets against a large body that has to cross their range to strike'),
  soft('tank', 'rifleman', 'its shell hurts several figures of a squad, and it outranges rifles'),
  soft('tank', 'warrior', 'armour against claws, and splash into the crowd'),
  soft('brute', 'rifleman', "armour 3 against rifles' small calibre"),
  soft('artillery', 'rifleman', 'range and a blast that reaches four figures'),
  soft('rifleman', 'rocket', "a cheap rate of fire against a slow reload"),
  soft('rifleman', 'spitter', 'acid is made for armour; riflemen are not large'),
  soft('spitter', 'tank', "acid's bonus against large bodies"),
  soft('warrior', 'rocket', 'a fast swarm overwhelms a slow reload'),
  hard('tank', 'bombard', 'a siege gun cannot fire at what stands inside its minimum range'),
  soft('rifleman', 'bombard', 'a siege gun cannot fire at what stands inside its minimum range'),
  hard('brute', 'artillery', 'a siege gun cannot fire at what stands inside its minimum range'),
  hard('rifleman', 'glider', 'ground fire into a flier that has to come close to strike'),
  soft('rocket', 'glider', 'ground fire into a flier that has to come close to strike'),
  soft('rifleman', 'gunship', 'a squad of rifles against one big flier'),
  hard('rocket', 'gunship', "rockets' bonus against a large flier"),
  hard('spitter', 'gunship', "acid's bonus against a large flier"),
  // The Warpacks (doc 158).
  soft('tank', 'brawler', 'armour against fists, and splash into the pack'),
  soft('brawler', 'rifleman', 'in the open a pack reaches the line (walls turn it, doc 129)'),
  soft('brawler', 'rocket', 'a fast pack overwhelms a slow reload'),
  soft('brawler', 'artillery', 'a pack runs inside a siege gun\'s minimum range'),
  soft('rifleman', 'lobber', 'five rifles against three throwers'),
  soft('lobber', 'tank', 'charges stuck on armour'),
  soft('lobber', 'rocket', 'charges burst among a slow-loading team'),
  hard('lobber', 'gunship', 'airburst charges and their bonus against a large, low flier'),
  soft('rocket', 'ringleader', 'rockets into a large body'),
  hard('ringleader', 'artillery', "a siege gun cannot fire at what stands inside its minimum range"),
  soft('rocket', 'walker', 'rockets into a large body'),
  soft('walker', 'rifleman', "armour 3 against rifles' small calibre"),
  soft('walker', 'artillery', 'armour 3 shrugs off shells while it walks into its own range'),
  hard('rifleman', 'kite', 'ground fire into a flier that has to come close to strike'),
  soft('rocket', 'kite', 'ground fire into a flier that has to come close to strike'),
  hard('kite', 'gunship', 'the gunship cannot shoot at fliers'),
  // The Stewards (doc 164). The caller is left out of the bands: its worth is the rift, not its beam.
  soft('tank', 'lancer', 'splash and a heavy shell burst through the shield; armour against a light beam'),
  soft('lancer', 'rocket', "quick beams against a slow reload, and no large body for the rockets' bonus"),
  soft('lancer', 'artillery', 'the shield soaks the first shells while it walks inside the minimum range'),
  soft('lancer', 'gunship', 'beams reach fliers, and one big flier cannot dodge them'),
  soft('seer', 'rocket', 'orbs burst among a slow-loading team from beyond its range'),
  soft('rocket', 'bulwark', 'rockets into a large body'),
  soft('bulwark', 'tank', 'a deep shield and a beam made for large bodies'),
  soft('bulwark', 'artillery', 'the shield holds while it walks inside the minimum range'),
  soft('bulwark', 'rifleman', "armour 3 against rifles' small calibre"),
  hard('rifleman', 'skimmer', 'ground fire into a light flier that has to come close to strike'),
  hard('skimmer', 'gunship', 'the gunship cannot shoot at fliers'),
  // The new roles (doc 172). The Stomper is held to the bands like every fighter; the sniper and the buggy are
  // specialists, held only to the counters listed here.
  soft('stomper', 'tank', 'an autocannon with a bonus against large bodies, and armour 4 against one shell at a time'),
  soft('stomper', 'walker', "armour 4 and the autocannon's bonus against a large walker"),
  soft('stomper', 'rifleman', "armour 4 against rifles' small calibre"),
  soft('stomper', 'artillery', 'armour 4 shrugs off shells while it walks inside the minimum range'),
  soft('stomper', 'seer', 'armour 4 against light orbs, and its splash bursts the shield'),
  soft('stomper', 'gunship', 'rocket pods made for fliers, and a large flier cannot dodge them'),
  soft('stomper', 'glider', 'rocket pods into a flier that has to come close to strike'),
  soft('stomper', 'kite', 'rocket pods into a flier that has to come close to strike'),
  soft('stomper', 'skimmer', 'rocket pods into a light flier that has to come close to strike'),
  hard('stomper', 'bombard', 'a siege gun cannot fire at what stands inside its minimum range'),
  soft('rocket', 'stomper', 'rockets into a large body'),
  soft('spitter', 'stomper', "acid's bonus against large bodies"),
  soft('lobber', 'stomper', 'charges burst on a large, slow walker'),
  soft('sniper', 'rifleman', 'range 9 against 5, and a long rifle with a bonus against infantry'),
  hard('sniper', 'rocket', 'a slow reload at short range against a long rifle made for infantry'),
  soft('sniper', 'warrior', 'a long rifle with a bonus against infantry, from beyond its reach'),
  soft('sniper', 'spitter', 'a long rifle against acid made for armour'),
  soft('sniper', 'brawler', 'a long rifle with a bonus against infantry, from beyond its reach'),
  soft('sniper', 'lobber', 'a long rifle outranges the throwers'),
  soft('buggy', 'sniper', "fast and armoured: it closes in quickly, and the long rifle's bonus is for infantry"),
  // Wave 14's specialists (doc 192), held only to the counters listed here like the sniper and the buggy.
  soft('flamer', 'rifleman', 'fire burns several figures at once, and cover does not help'),
  soft('flamer', 'warrior', 'a swarm of claws runs into the fire'),
  soft('flamer', 'brawler', 'fire into the pack'),
  soft('tank', 'flamer', 'armour against small quick flames, and a gun that outranges them'),
  soft('mortar', 'rifleman', 'shells burst among a slow squad from beyond its rifles'),
  soft('mortar', 'lobber', 'shells from beyond the throwers\' reach'),
  soft('mortar', 'spitter', 'shells burst among slow acid beetles from beyond their reach'),
  soft('warrior', 'mortar', 'fast claws inside the minimum range'),
  soft('tank', 'mortar', 'armour shrugs off shells, and a large body inside the minimum range'),
  soft('carrier', 'rifleman', 'armour 3 against rifles, and an MG into the squad'),
  soft('rocket', 'carrier', 'rockets into a large body'),
  hard('flakTank', 'glider', 'twin cannons made for fliers'),
  hard('flakTank', 'kite', 'twin cannons into the scrap gliders'),
  hard('flakTank', 'skimmer', 'twin cannons into the light skimmers'),
  hard('flakTank', 'gunship', 'twin cannons with a bonus against a large flier that cannot shoot back'),
  // Wave 15's specialists (doc 198).
  hard('flakTank', 'strafer', 'twin cannons made for fliers, against a plane that has to come close to fire'),
  soft('commando', 'rocket', 'quick carbines at close range against a slow reload'),
  soft('sniper', 'commando', 'the long rifle picks off a two-figure team before its carbines reach'),
  soft('flamer', 'commando', 'fire clears the two figures out of any cover'),
  // Wave 16's Warpacks (doc 203). Gunners, harpooners, blimps and hurlers are held to the bands; torchers, skulkers,
  // racers, rattlers and haulers are specialists, held only to the counters listed here.
  soft('gunner', 'rocket', 'four pipes at a quick rate against a slow reload'),
  soft('tank', 'gunner', 'its shell hurts several figures of a squad, and it outranges the pipes'),
  soft('stomper', 'gunner', "armour 4 against the pipes' small slugs"),
  hard('gunner', 'gunship', 'four pipes into one big flier'),
  soft('harpooner', 'tank', 'barbs made for large bodies, and the snare holds it in their range'),
  soft('harpooner', 'stomper', 'barbs made for a large walker, and the snare holds it in their range'),
  soft('rifleman', 'harpooner', 'five rifles against three slow harpoons'),
  soft('torch', 'rifleman', 'fire burns several figures at once, and cover does not help'),
  soft('tank', 'torch', 'armour against flames, and a gun that outranges them'),
  soft('hauler', 'rifleman', 'armour 3 against rifles, and an MG into the squad'),
  soft('rocket', 'hauler', 'rockets into a large body'),
  soft('rifleman', 'racer', 'a squad of rifles against a light trike'),
  soft('tank', 'racer', 'armour against a light gun, and a shell that wrecks a trike'),
  soft('racer', 'artillery', 'a fast trike inside the minimum range'),
  soft('skulker', 'rocket', 'scatter guns at close range against a slow reload'),
  soft('sniper', 'skulker', 'the long rifle picks the crouched figures off before the scatter guns reach'),
  soft('flamer', 'skulker', 'fire clears the figures out from under their sheets'),
  hard('rattler', 'gunship', 'a drum of pipes made for fliers, against one that cannot shoot back'),
  hard('rattler', 'strafer', 'a drum of pipes made for fliers, against a plane that has to come close'),
  soft('rocket', 'blimp', "rockets' bonus against a large, slow flier"),
  soft('rifleman', 'blimp', 'a squad of rifles against a slow gasbag'),
  soft('stomper', 'blimp', 'rocket pods into a slow, large flier'),
  hard('flakTank', 'blimp', 'twin cannons made for fliers, against a gasbag that cannot shoot back'),
  soft('tank', 'hurler', 'a catapult cannot throw at what stands inside its minimum range'),
  hard('stomper', 'hurler', 'a catapult cannot throw at what stands inside its minimum range'),
  // wave 17's Stewards (doc 208)
  hard('duelist', 'artillery', 'a fast blade inside the minimum range of guns that cannot turn on it'),
  soft('duelist', 'rocket', 'blades against a slow reload, and a shield that soaks the first volley'),
  soft('piercer', 'tank', 'a lance made to bore through armour, against a large hull'),
  soft('piercer', 'stomper', 'a lance made to bore through armour, against a large walker'),
  hard('rifleman', 'piercer', 'a slow lance wasted on a squad that loses one figure a shot'),
  hard('glint', 'gunship', 'prongs made for fliers, against one that cannot dodge'),
  hard('glint', 'strafer', 'prongs made for fliers, against a plane that has to come close'),
  hard('dart', 'gunship', 'a fast hunter of fliers against a slow one'),
  hard('dart', 'lifter', 'a fast hunter of fliers against an unarmed one'),
  soft('rocket', 'sail', "rockets' bonus against a large, slow flier"),
  soft('rifleman', 'sail', 'a squad of rifles against a slow sail that burns the ground'),
  soft('stomper', 'sail', 'rocket pods into a slow, large flier'),
  hard('flakTank', 'sail', 'twin cannons made for fliers, against a sail that cannot shoot back'),
  soft('luminary', 'artillery', 'a beam that leaps and a shield that soaks the shells, walking inside their range'),
  soft('luminary', 'gunship', 'a beam that reaches fliers, from the biggest shield of the family'),
  soft('stomper', 'luminary', 'a large walker with its rocket pods, against one large being'),
  // wave 18's Swarm (doc 213)
  soft('burster', 'rifleman', 'a fast acid blast into a squad packed close'),
  hard('burster', 'rocket', 'a fast acid blast into a squad whose rockets are made for armour'),
  soft('tank', 'burster', 'a cannon that ends a soft runner before it closes, and armour against the blast'),
  hard('stomper', 'burster', 'a walker too big to fear one acid blast, its guns ending the runners'),
  soft('delver', 'rifleman', 'spines from under the ground into a squad, splashing'),
  soft('delver', 'rocket', 'spines from under the ground into a squad, splashing'),
  soft('tank', 'delver', 'a shell on a creature that cannot hurt armour much'),
  soft('stomper', 'delver', 'a large walker and its rocket pods against a creature in the sand'),
  soft('borer', 'tank', 'acid made to eat through armour, against a large hull'),
  soft('borer', 'stomper', 'acid made to eat through armour, against a large walker'),
  soft('borer', 'artillery', 'acid made to eat through armour, against a large gun that is slow to turn'),
  hard('rifleman', 'borer', 'a slow acid stream wasted on a squad that loses one figure a shot'),
  hard('quill', 'gunship', 'quick spines made for fliers, against one that cannot dodge'),
  hard('quill', 'strafer', 'quick spines made for fliers, against a plane that has to come close'),
  hard('quill', 'lifter', 'quick spines made for fliers, against an unarmed one'),
  hard('thorn', 'gunship', 'a fast flier made to hunt fliers, against a slow one'),
  hard('thorn', 'lifter', 'a fast flier made to hunt fliers, against an unarmed one'),
  hard('thorn', 'strafer', 'a fast flier made to hunt fliers, against a plane that has to come close'),
  hard('drifter', 'tank', 'acid falling from the air on a hull that cannot aim up'),
  hard('drifter', 'artillery', 'acid falling from the air on a gun that cannot aim up'),
  soft('rifleman', 'drifter', 'a squad of rifles against a slow, large flier'),
  soft('rocket', 'drifter', "rockets' bonus against a large, slow flier"),
  soft('stomper', 'drifter', 'rocket pods into a slow, large flier'),
  hard('flakTank', 'drifter', 'twin cannons made for fliers, against one that cannot shoot back'),
  hard('maw', 'rifleman', 'one huge bite that eats a squad and feeds on it'),
  soft('maw', 'tank', 'a huge bite through armour, and it feeds on what it bites'),
  hard('maw', 'artillery', 'a huge creature walking inside the guns\' range, feeding on them'),
  soft('rocket', 'maw', "rockets' bonus against one large creature, from range"),
  hard('gunship', 'maw', 'a flier the biggest creature cannot reach'),
  hard('rocket', 'spinner', 'rockets on a weak creature whose web holds only vehicles'),
];

/** Bands (doc 153): an unlisted pair's exchange at equal value, a counter's least exchange, a mirror's, and the
 * money a soft counter's loser needs to turn the fight. */
export const BANDS = { even: [0.5, 2], counter: 1.2, mirror: [0.7, 1.4], money: 2 } as const;

/** The designed counter between two kinds, either way round, or null. */
export const counterOf = (a: UnitKind, b: UnitKind): Counter | null =>
  COUNTERS.find((c) => (c.winner === a && c.loser === b) || (c.winner === b && c.loser === a)) ?? null;
