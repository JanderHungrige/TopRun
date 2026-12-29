import type { Scene } from '../../core/scene';
import { missionOf } from '../../data/rts/missions';
import { reelDue } from '../../game/rts/newsreel';
import type { GameContext } from '../../game/state';
import type { CommandRoute } from '../command-load';
import { CommandMapScene } from './command-map';
import { FieldBaseScene } from './field-base';
import { MatchScene } from './match-scene';
import { NewsreelScene } from './newsreel';
import { RtsMissionScene } from './mission-scene';

// The COMMAND chunk's door (doc 177): the scene a COMMAND route opens once the chunk is loaded — Camp Promise (doc 220),
// a Frontier Reel (doc 221), the campaign map, a mission, or a free skirmish in the pilot's camo (doc 190).

export function commandScene(game: GameContext, route: CommandRoute): Scene {
  switch (route.to) {
    case 'commandBase': {
      const reel = reelDue(game.save.command);
      return reel ? new NewsreelScene(game, reel, route) : new FieldBaseScene(game);
    }
    case 'newsreel':
      return new NewsreelScene(game, route.reel, route.then);
    case 'command':
      return new CommandMapScene(game, route.select ?? null);
    case 'commandMission':
      return new RtsMissionScene(game, missionOf(route.mission));
    case 'commandSkirmish':
      return new MatchScene(game, route.family, route.map, { level: route.level, camo: game.save.command.camo });
    default:
      throw new Error(`unhandled: ${route satisfies never}`);
  }
}
