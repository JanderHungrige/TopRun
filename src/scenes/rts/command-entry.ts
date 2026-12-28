import type { Scene } from '../../core/scene';
import { missionOf } from '../../data/rts/missions';
import type { GameContext } from '../../game/state';
import type { CommandRoute } from '../command-load';
import { CommandMapScene } from './command-map';
import { RtsMissionScene } from './mission-scene';

// The COMMAND chunk's door (doc 177): the scene a COMMAND route opens once the chunk is loaded.

export function commandScene(game: GameContext, route: CommandRoute): Scene {
  switch (route.to) {
    case 'command':
      return new CommandMapScene(game, route.select ?? null);
    case 'commandMission':
      return new RtsMissionScene(game, missionOf(route.mission));
    default:
      throw new Error(`unhandled: ${route satisfies never}`);
  }
}
