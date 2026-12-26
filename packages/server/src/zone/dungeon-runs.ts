import { Dungeon, MAPS, Rng, World } from '@ctl/shared';
import type { Game } from '@ctl/shared';

const MAX_DUNGEON_LEVEL = 20;

/** Các lượt bí cảnh đang mở trong một khu, theo tổ đội hoặc theo người. */
export class DungeonRuns {
  private runs = new Map<string, World>();
  constructor(private outside: World) {}

  /** Cả tổ đội dùng chung một lượt; đồng đội vào sau thì nhập vào lượt đang mở. */
  open(game: Game, level: number): World {
    const key = game.partyId || `#${game.playerId}`;
    const current = this.runs.get(key);
    if (current?.dungeon && !current.dungeon.outcome && current.players.length) return current;

    const teammates = game.partyId
      ? this.outside.players.filter(player => player.partyId === game.partyId && player !== game)
      : [];
    const teammateLevels = teammates.map(player => Math.min(MAX_DUNGEON_LEVEL, player.character.level));
    const world = new World(MAPS.bi_canh, new Rng(this.outside.rng.int(1, 2 ** 30)), true);
    world.dungeon = new Dungeon(world, Math.max(level, ...teammateLevels), game.partyId);
    this.runs.set(key, world);
    for (const player of teammates) {
      player.emit({ type: 'dungeon', phase: 'call', name: game.character.name });
    }
    return world;
  }

  dropEmpty() {
    for (const [key, world] of this.runs) {
      if (!world.players.length) {
        this.runs.delete(key);
      }
    }
  }
}
