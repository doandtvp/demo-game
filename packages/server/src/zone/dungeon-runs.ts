import { Dungeon, dungeonLevel, DUNGEONS, MAPS, Rng, World } from '@ctl/shared';
import type { DungeonId, Game } from '@ctl/shared';

/** Các lượt vượt ải đang mở trong một khu, theo tổ đội hoặc theo người. */
export class DungeonRuns {
  private runs = new Map<string, World>();
  constructor(private outside: World) {}

  /** Cả tổ đội dùng chung một lượt; đồng đội vào sau thì nhập vào lượt đang mở. Chỗ chỉ vào được một mình thì mỗi người một lượt. */
  open(game: Game, id: DungeonId, level: number): World {
    const partyId = DUNGEONS[id].isSolo ? '' : game.partyId;
    const key = `${id}:${partyId || `#${game.playerId}`}`;
    const current = this.runs.get(key);
    if (current?.dungeon && !current.dungeon.outcome && current.players.length) return current;

    const teammates = partyId
      ? this.outside.players.filter(player => player.partyId === partyId && player !== game)
      : [];
    const teammateLevels = teammates.map(player => dungeonLevel(id, player.character.level));
    const world = new World(MAPS[id], new Rng(this.outside.rng.int(1, 2 ** 30)), true);
    world.dungeon = new Dungeon(id, world, Math.max(level, ...teammateLevels), partyId);
    this.runs.set(key, world);
    for (const player of teammates) {
      player.emit({ type: 'dungeon', map: id, phase: 'call', name: game.character.name });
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
