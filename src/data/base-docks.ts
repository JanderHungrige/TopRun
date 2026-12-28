import { PILOT_FLOOR_Y, type AreaRect, type AreaTable, type BaseAreaDef, type BaseAreaId } from './base-areas';

// The home base's picture looks (docs 73, 76, 91–95, 111): the carrier lounge (maps 1–2), the helicopter base (map 3), the
// sea lounge (map 4), the space lounge (map 5), the jungle camp (map 6) and the steppe tent (map 7), each a generated picture with every area's hotspot,
// name plate and stand point placed on the picture's own objects, and the places the game draws over it — the flip board,
// the chalkboard's slate, the TV cart or the TV's picture, the neon sign. The way to the map is the carrier's opening onto
// the flight deck, the helicopter base's, the jungle camp's and the steppe tent's map tables, the sea lounge's globe and the space lounge's
// holo table.

/** Where the command post stands (doc 177): its centre x and floor line (logical px) and its size against the pilot. */
export interface PostSpot {
  x: number;
  foot: number;
  scale: number;
}

/** The code-drawn hangar's command post (doc 30's hangar, while a picture loads). */
export const HANGAR_POST: PostSpot = { x: 82, foot: 700, scale: 1.1 };

const area = (id: BaseAreaId, row: BaseAreaDef['row'], hot: AreaRect, plate: { x: number; y: number }, standX: number, deep?: { y: number; via?: number }): BaseAreaDef =>
  ({ id, row, hot, plate, standX, ...(deep ? { standY: deep.y, via: deep.via ?? standX } : {}) });

/**
 * How a wall with boards on it is seen: its far (right) edge `slant` × the board's height shorter at the top and at the
 * bottom, evenly about the middle (doc 95), or running away to a vanishing point in logical px (doc 92 B1).
 */
export type WallTilt = { slant: number } | { vanish: { x: number; y: number } };

export interface DockLayout {
  /** The picture's scoreboard: world 1's flip board covers it, `boardRows` rows of tiles (the ladder's three, blank
   *  rows below on a tall board). */
  board: AreaRect;
  boardRows: number;
  /** The picture's chalkboard: world 1's framed chalkboard covers it. */
  slate: AreaRect;
  /** Boards on a wall seen at an angle (doc 95, doc 92 B1): the flip board and the chalkboard are laid onto the wall
   *  column by column; flat when missing. */
  wall?: WallTilt;
  /** The TV cart's footprint (left, floor line); null where the picture has its own TV (`picturedTv`). */
  tv: { x: number; base: number } | null;
  /** The picture's own TV (doc 93): its screen, where the game plays the TV's picture, and the video recorder's clock. */
  picturedTv?: { screen: AreaRect; clock: { x: number; y: number } };
  /** The neon sign over the rec room: the joystick sign covers the picture's own. */
  neon: AreaRect;
  /** The globe drawn in code, the way to the map (doc 76); null where the picture's own windows are. */
  globe: AreaRect | null;
  /** The pilot's scale on this dock's floor, so a grown-up is as tall as its lockers and doors say (doc 76). */
  pilot: number;
  /** The command post, the way into COMMAND (doc 177), on a free piece of floor. */
  post: PostSpot;
  /** Whether the picture has a walk-behind mask (`<look>-front.png`): what stands in front of the pilot (doc 92). */
  front?: boolean;
  /** A look with depth (doc 92): the horizon's y; the pilot's scale is `pilot` on the front line and shrinks towards it. */
  horizon?: number;
}

/** The pilot's scale with the feet on floor line y: shrinking towards the horizon on a look with depth (doc 92). */
export const scaleAt = (L: DockLayout, y: number): number => (L.horizon === undefined ? L.pilot : (L.pilot * (y - L.horizon)) / (PILOT_FLOOR_Y - L.horizon));

/** The carrier lounge D (maps 1–2, doc 91): the rec room alcove with the arcade and the lockers on the left, the scoreboard
 *  over the long chalkboard, the couch on its rug, the open steel door into the hangar hall (the craft), the cork board on the
 *  right wall and the big opening onto the flight deck (the way to the map); the TV cart stands on the free floor by the
 *  couch. Depth (doc 92): the arcade and the lockers a step back, the door up the lane between the coffee table and the TV
 *  cart, the opening on its threshold. */
export const CARRIER_AREAS: AreaTable = Object.freeze({
  fun: area('fun', 'floor', { x: 76, y: 160, w: 200, h: 360 }, { x: 176, y: 148 }, 176, { y: 560 }),
  tv: area('tv', 'floor', { x: 886, y: 375, w: 156, h: 282 }, { x: 964, y: 363 }, 964),
  locker: area('locker', 'floor', { x: 216, y: 246, w: 118, h: 274 }, { x: 275, y: 234 }, 275, { y: 560 }),
  photos: area('photos', 'mid', { x: 956, y: 254, w: 62, h: 118 }, { x: 987, y: 242 }, 987),
  jet: area('jet', 'floor', { x: 726, y: 226, w: 158, h: 266 }, { x: 805, y: 214 }, 790, { y: 495 }), // the door's left side: the jet stays in view
  ladder: area('ladder', 'wall', { x: 378, y: 166, w: 244, h: 92 }, { x: 500, y: 154 }, 500),
  chalk: area('chalk', 'mid', { x: 378, y: 264, w: 356, h: 136 }, { x: 556, y: 252 }, 556),
  command: area('command', 'floor', { x: 36, y: 536, w: 130, h: 144 }, { x: 101, y: 524 }, 200), // the command post (doc 177)
  exit: area('exit', 'floor', { x: 1044, y: 150, w: 196, h: 380 }, { x: 1142, y: 138 }, 1142, { y: 580 }),
});

export const CARRIER_LAYOUT: DockLayout = {
  board: { x: 382, y: 170, w: 236, h: 82 },
  boardRows: 3,
  slate: { x: 384, y: 270, w: 344, h: 124 },
  tv: { x: 888, base: 655 },
  neon: { x: 106, y: 108, w: 140, h: 42 },
  globe: null,
  pilot: 1,
  post: { x: 100, foot: 674, scale: 1.2 },
  horizon: 270,
};

/** The helicopter base's hangar corner K2 (map 3, doc 92): the pink arcade between the lockers, the scoreboard over the
 *  chalkboard, the cork board, the couch and coffee table on the rug, the huge open gate with the helicopter outside (the
 *  craft), the map table in the right foreground (the way to the map, drawn over the pilot). The room has depth: the pilot
 *  walks the front line and goes up the free lane between the coffee table and the map table to the gate, the TV and the
 *  photos, smaller the deeper he goes. */
export const HELI_AREAS: AreaTable = Object.freeze({
  fun: area('fun', 'floor', { x: 104, y: 340, w: 104, h: 262 }, { x: 156, y: 328 }, 160, { y: 612 }),
  tv: area('tv', 'floor', { x: 656, y: 400, w: 76, h: 126 }, { x: 694, y: 388 }, 728, { y: 556, via: 750 }),
  locker: area('locker', 'floor', { x: 224, y: 342, w: 80, h: 236 }, { x: 264, y: 330 }, 264, { y: 600 }),
  photos: area('photos', 'mid', { x: 652, y: 322, w: 92, h: 72 }, { x: 698, y: 310 }, 734, { y: 532, via: 750 }),
  jet: area('jet', 'floor', { x: 822, y: 176, w: 356, h: 316 }, { x: 1000, y: 164 }, 900, { y: 512, via: 750 }),
  ladder: area('ladder', 'wall', { x: 296, y: 184, w: 236, h: 124 }, { x: 414, y: 172 }, 414),
  chalk: area('chalk', 'mid', { x: 298, y: 308, w: 304, h: 134 }, { x: 450, y: 296 }, 450),
  command: area('command', 'floor', { x: 24, y: 604, w: 152, h: 112 }, { x: 100, y: 592 }, 200), // the command post (doc 177)
  exit: area('exit', 'floor', { x: 790, y: 496, w: 470, h: 224 }, { x: 1025, y: 484 }, 1030),
});

export const HELI_LAYOUT: DockLayout = {
  board: { x: 300, y: 190, w: 226, h: 112 },
  boardRows: 3,
  slate: { x: 300, y: 312, w: 300, h: 126 }, // world 1's chalkboard over the picture's and the first cork board, as wide as it wants
  // The wall runs away to the right: the picture's scoreboard and chalkboard edges meet about here (doc 92 B1).
  wall: { vanish: { x: 1400, y: 355 } },
  tv: { x: 660, base: 522 },
  neon: { x: 104, y: 296, w: 104, h: 40 },
  globe: null,
  pilot: 0.91,
  post: { x: 98, foot: 708, scale: 1.1 },
  front: true,
  horizon: 417,
};

/** The space lounge H81 (map 5, doc 94): cozy crew quarters inside the hull — the pink rec room through a doorway on the
 *  left, the lockers, the scoreboard over the big chalkboard, the cork board, the couch on its rug, the flat-screen TV on a
 *  battered cabinet, the big square window with the docked starfighter against a huge planet (the craft) and the glowing
 *  holographic map table in front of it (the way to the map; the pilot walks behind it, doc 92). */
export const SPACE_AREAS: AreaTable = Object.freeze({
  fun: area('fun', 'floor', { x: 60, y: 140, w: 170, h: 410 }, { x: 145, y: 128 }, 150, { y: 548 }),
  tv: area('tv', 'floor', { x: 700, y: 332, w: 154, h: 110 }, { x: 777, y: 320 }, 612),
  locker: area('locker', 'floor', { x: 200, y: 214, w: 146, h: 318 }, { x: 273, y: 202 }, 275, { y: 548 }),
  photos: area('photos', 'mid', { x: 724, y: 204, w: 90, h: 118 }, { x: 769, y: 192 }, 700),
  jet: area('jet', 'wall', { x: 900, y: 64, w: 336, h: 352 }, { x: 1068, y: 52 }, 1000, { y: 495 }),
  ladder: area('ladder', 'wall', { x: 388, y: 102, w: 296, h: 106 }, { x: 536, y: 90 }, 500),
  chalk: area('chalk', 'mid', { x: 380, y: 214, w: 334, h: 194 }, { x: 547, y: 202 }, 560),
  command: area('command', 'floor', { x: 64, y: 556, w: 150, h: 146 }, { x: 139, y: 544 }, 250), // the command post (doc 177)
  exit: area('exit', 'floor', { x: 834, y: 456, w: 440, h: 244 }, { x: 1054, y: 444 }, 1050),
});

export const SPACE_LAYOUT: DockLayout = {
  board: { x: 392, y: 104, w: 290, h: 102 },
  boardRows: 3,
  slate: { x: 388, y: 224, w: 318, h: 178 },
  tv: null,
  picturedTv: { screen: { x: 710, y: 342, w: 134, h: 88 }, clock: { x: 712, y: 454 } },
  neon: { x: 96, y: 186, w: 100, h: 34 },
  globe: null,
  pilot: 1.05,
  post: { x: 138, foot: 694, scale: 1.2 },
  front: true,
  horizon: 190,
};

/** The underwater lounge D41 (map 4, doc 93): the whole left wall one big window with the docked submarine's bow right
 *  outside (the craft), the antique floor globe in front of it (the way to the map), the scoreboard over the big chalkboard
 *  on the back wall, the couch, the old TV with its video recorder on a cabinet, the cork board, the pink rec room through
 *  the doorway on the right and the lockers along the right wall. The room has depth: the window, the TV, the photos, the
 *  rec room and the lockers are a step or two back from the front line, which runs right of the globe. */
export const SEA_AREAS: AreaTable = Object.freeze({
  fun: area('fun', 'floor', { x: 944, y: 220, w: 128, h: 326 }, { x: 1008, y: 208 }, 1005, { y: 555 }),
  tv: area('tv', 'floor', { x: 776, y: 390, w: 132, h: 150 }, { x: 842, y: 378 }, 735, { y: 572 }),
  locker: area('locker', 'floor', { x: 1086, y: 150, w: 194, h: 500 }, { x: 1183, y: 138 }, 1150, { y: 605 }),
  photos: area('photos', 'mid', { x: 846, y: 254, w: 72, h: 108 }, { x: 882, y: 242 }, 928, { y: 555 }),
  jet: area('jet', 'wall', { x: 44, y: 24, w: 360, h: 344 }, { x: 224, y: 12 }, 400, { y: 585 }),
  ladder: area('ladder', 'wall', { x: 520, y: 150, w: 318, h: 94 }, { x: 679, y: 138 }, 700),
  chalk: area('chalk', 'mid', { x: 520, y: 248, w: 318, h: 144 }, { x: 679, y: 236 }, 600),
  command: area('command', 'floor', { x: 982, y: 552, w: 100, h: 150 }, { x: 1032, y: 540 }, 940), // the command post (doc 177)
  exit: area('exit', 'floor', { x: 80, y: 376, w: 216, h: 324 }, { x: 188, y: 364 }, 360),
});

export const SEA_LAYOUT: DockLayout = {
  board: { x: 522, y: 152, w: 314, h: 90 },
  boardRows: 3,
  slate: { x: 526, y: 254, w: 304, h: 132 },
  tv: null,
  picturedTv: { screen: { x: 796, y: 404, w: 56, h: 40 }, clock: { x: 800, y: 472 } },
  neon: { x: 946, y: 166, w: 122, h: 40 },
  globe: null,
  pilot: 1.05,
  post: { x: 1032, foot: 692, scale: 1.1 },
  horizon: 240,
};

/** The jungle camp L121 (map 6, doc 95): a run-down field camp under torn camouflage nets in the rainforest — the hut with
 *  the scoreboard over the chalkboard (on a wall seen at an angle) and its photos, the lockers, the lab cabinet with its
 *  green window, the board-game table, the muddy track to the ground base's buildings (the build layer), the giant mech's
 *  leg on the right (the craft), the map table (the way to the map) and the TV on crates. The pilot walks behind the
 *  tables (doc 92); the hut's spots share one row a step back. */
export const JUNGLE_AREAS: AreaTable = Object.freeze({
  fun: area('fun', 'floor', { x: 78, y: 496, w: 330, h: 110 }, { x: 243, y: 484 }, 470),
  tv: area('tv', 'floor', { x: 1108, y: 428, w: 172, h: 240 }, { x: 1194, y: 416 }, 1050),
  locker: area('locker', 'floor', { x: 358, y: 322, w: 86, h: 186 }, { x: 401, y: 310 }, 400, { y: 520, via: 520 }),
  photos: area('photos', 'mid', { x: 316, y: 280, w: 42, h: 118 }, { x: 337, y: 268 }, 340, { y: 520, via: 520 }),
  jet: area('jet', 'wall', { x: 870, y: 0, w: 410, h: 426 }, { x: 1075, y: 12 }, 820, { y: 505 }),
  base: area('base', 'mid', { x: 580, y: 262, w: 310, h: 168 }, { x: 735, y: 250 }, 665, { y: 465 }),
  lab: area('lab', 'floor', { x: 444, y: 316, w: 106, h: 196 }, { x: 497, y: 304 }, 495, { y: 520, via: 520 }),
  ladder: area('ladder', 'wall', { x: 142, y: 210, w: 172, h: 84 }, { x: 228, y: 198 }, 180, { y: 520, via: 520 }),
  chalk: area('chalk', 'mid', { x: 116, y: 296, w: 224, h: 162 }, { x: 228, y: 284 }, 240, { y: 520, via: 520 }),
  command: area('command', 'floor', { x: 558, y: 468, w: 104, h: 142 }, { x: 610, y: 456 }, 700), // the command post (doc 177)
  exit: area('exit', 'floor', { x: 758, y: 500, w: 350, h: 220 }, { x: 933, y: 488 }, 900),
});

export const JUNGLE_LAYOUT: DockLayout = {
  board: { x: 144, y: 216, w: 168, h: 74 },
  boardRows: 3,
  slate: { x: 128, y: 314, w: 192, h: 126 },
  wall: { slant: 0.05 },
  tv: null,
  picturedTv: { screen: { x: 1134, y: 450, w: 60, h: 80 }, clock: { x: 1150, y: 576 } },
  neon: { x: 8, y: 228, w: 104, h: 34 },
  globe: null,
  pilot: 0.95,
  post: { x: 610, foot: 604, scale: 1 },
  front: true,
  horizon: 370,
};

/** The steppe outpost's command tent (map 7, doc 111): canvas, poles and string lights — the arcade's pink corner, the
 *  lockers and their cork board, the scoreboard over the chalkboard, the lab container's door with its violet window, the
 *  tent flap open onto the motor pool's tank (the craft), the map table (the way to the map) and the TV on crates. The
 *  pilot walks behind the table and the sofa (doc 92): the left corner is a step back up the lane by the sofa, the lab
 *  door and the flap further back up the lane by the TV. */
export const STEPPE_AREAS: AreaTable = Object.freeze({
  fun: area('fun', 'floor', { x: 70, y: 326, w: 112, h: 236 }, { x: 126, y: 314 }, 150, { y: 560, via: 292 }),
  tv: area('tv', 'floor', { x: 1034, y: 398, w: 246, h: 322 }, { x: 1157, y: 386 }, 985),
  locker: area('locker', 'floor', { x: 180, y: 330, w: 110, h: 226 }, { x: 235, y: 318 }, 236, { y: 560, via: 292 }),
  photos: area('photos', 'wall', { x: 182, y: 248, w: 62, h: 72 }, { x: 213, y: 236 }, 214, { y: 560, via: 292 }),
  jet: area('jet', 'wall', { x: 836, y: 176, w: 404, h: 228 }, { x: 1038, y: 164 }, 935, { y: 500, via: 935 }),
  lab: area('lab', 'mid', { x: 540, y: 242, w: 190, h: 222 }, { x: 635, y: 230 }, 640, { y: 474, via: 935 }),
  ladder: area('ladder', 'wall', { x: 254, y: 190, w: 230, h: 62 }, { x: 369, y: 178 }, 296, { y: 560, via: 292 }),
  chalk: area('chalk', 'mid', { x: 248, y: 254, w: 238, h: 144 }, { x: 367, y: 242 }, 298, { y: 560, via: 292 }),
  command: area('command', 'floor', { x: 884, y: 470, w: 140, h: 180 }, { x: 954, y: 458 }, 870), // the command post (doc 177)
  exit: area('exit', 'floor', { x: 320, y: 450, w: 548, h: 262 }, { x: 594, y: 438 }, 600),
});

export const STEPPE_LAYOUT: DockLayout = {
  board: { x: 264, y: 198, w: 212, h: 48 },
  boardRows: 3,
  slate: { x: 290, y: 265, w: 186, h: 124 },
  tv: null,
  picturedTv: { screen: { x: 1058, y: 458, w: 104, h: 124 }, clock: { x: 1068, y: 652 } },
  neon: { x: 74, y: 288, w: 102, h: 30 },
  globe: null,
  pilot: 0.92,
  post: { x: 954, foot: 642, scale: 1.1 },
  front: true,
  horizon: 300,
};
