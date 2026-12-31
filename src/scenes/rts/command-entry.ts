import type { Scene } from '../../core/scene';
import { worldOf } from '../../data/rts/art';
import { missionOf } from '../../data/rts/missions';
import { firstSelected, worldOfMission } from '../../game/command-map';
import { wornCamo } from '../../game/command-save';
import { reelDue } from '../../game/rts/newsreel';
import type { GameContext } from '../../game/state';
import type { CommandRoute } from '../command-load';
import { CommandMapScene } from './command-map';
import { FieldBaseScene } from './field-base';
import { MatchScene } from './match-scene';
import { NewsreelScene } from './newsreel';
import { RtsMissionScene } from './mission-scene';

// The COMMAND chunk's door (doc 177): the scene a COMMAND route opens once the chunk is loaded — a field world's camp
// (doc 220), a Frontier Reel (doc 221; the welcome one plays before the first look at the map, doc 253), its map, a mission, or a free skirmish in the pilot's camo (doc 190).

export function commandScene(game: GameContext, route: CommandRoute): Scene {
  switch (route.to) {
    case 'commandBase': {
      const reel = reelDue(game.save.command, route.world);
      return reel ? new NewsreelScene(game, reel, route) : new FieldBaseScene(game, route.world);
    }
    case 'newsreel':
      return new NewsreelScene(game, route.reel, route.then);
    case 'command': {
      const reel = reelDue(game.save.command, (!route.select && route.world) || worldOfMission(firstSelected(game.save.command, route.select ?? null)));
      return reel ? new NewsreelScene(game, reel, route) : new CommandMapScene(game, route.select ?? null, route.world ?? null);
    }
    case 'commandMission':
      return new RtsMissionScene(game, missionOf(route.mission));
    case 'commandSkirmish':
      return new MatchScene(game, route.family, route.map, { level: route.level, camo: wornCamo(game.save.command, worldOf(route.map)) }, route.ally ?? null);
    default:
      throw new Error(`unhandled: ${route satisfies never}`);
  }
}
