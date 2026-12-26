import { describe, expect, it } from 'vitest';
import { MAPS, SOLID, TILE, tileAt } from '../src';
import type { Game, MapDef, TileMap } from '../src';
import { noInput } from '../src/game/input';
import type { Mob } from '../src/world/entities';
import { populate } from '../src/world/spawning';
import { createFarmHero } from './helpers/farm-hero';
import { WILD_MAPS } from './helpers/wild-maps';

/** Rộng hơn thì ảnh nền vượt cỡ card đồ họa yếu chịu được. */
const MAX_MAP_WIDTH = 256;
/** Khe hẹp hơn ngần này ô thì quái rơi vào là đi qua đi lại một chỗ. */
const MIN_GAP_WIDTH = 5;

/** Thân con quái có lấn vào ô đặc không, chừa 3 px cho mép. */
function isInsideWall(tiles: TileMap, { body }: Mob): boolean {
  const halfWidth = body.w / 2 - 3;
  for (let y = body.y - body.h + 3; y < body.y - 2; y += 6) {
    for (const x of [body.x - halfWidth, body.x, body.x + halfWidth]) {
      if (tileAt(tiles, Math.floor(x / TILE), Math.floor(y / TILE)) === SOLID) return true;
    }
  }
  return false;
}
const describeMob = ({ type, minX, homeY, body }: Mob) =>
  `${type} ổ ${minX / TILE}@${homeY / TILE}, đang ở (${(body.x / TILE).toFixed(1)}, ${(body.y / TILE).toFixed(1)})`;

function respawnAll({ world }: Game) {
  world.mobs = [];
  populate(world);
}

type Spawn = MapDef['spawns'][number];
/** Những chỗ đứng khó chịu quanh một ổ: bên kia vách, trên cao, dưới thấp. */
const awkwardSpotsAround = ({ x0, x1, y }: Spawn): [x: number, y: number][] => [
  [x0 - 5, y],
  [x1 + 5, y],
  [x0 - 3, y + 4],
  [x1 + 3, y - 4],
  [Math.floor((x0 + x1) / 2), y + 5],
];
/** Người chơi đứng im một chỗ, cả ổ đuổi theo trong năm giây. */
function lureNest(game: Game, spawn: Spawn, x: number, y: number) {
  const { motion, character, world, map } = game;
  respawnAll(game);
  const nest = game.mobs.filter(
    mob => mob.type === spawn.mob && mob.minX === spawn.x0 * TILE && mob.homeY === spawn.y * TILE,
  );
  world.mobs = nest;
  for (let tick = 0; tick < 5 * 60; tick++) {
    motion.x = x * TILE + 8;
    motion.y = y * TILE;
    motion.vy = 0;
    character.hp = game.stats.hp;
    for (const mob of nest) {
      mob.aggressive = true;
    }
    game.tick(noInput());
    game.drainEvents();
    if (tick % 6 === 0) {
      const stuck = nest.find(mob => mob.state !== 'dead' && isInsideWall(map.tiles, mob));
      if (stuck) {
        expect.fail(`${describeMob(stuck)}, người ở (${x}, ${y})`);
      }
    }
  }
}

/** Các khe hẹp kẹp giữa hai vách cao từ hai ô trở lên. */
function findNarrowGaps(tiles: TileMap): string[] {
  const isSolid = (x: number, y: number) => tileAt(tiles, x, y) === SOLID;
  const isWall = (x: number, floorY: number) => isSolid(x, floorY - 1) && isSolid(x, floorY - 2);
  const isFloor = (x: number, y: number) => isSolid(x, y) && !isSolid(x, y - 1);
  const gaps: string[] = [];
  for (let y = 2; y < tiles.h; y++) {
    for (let x = 1; x < tiles.w - 1; x++) {
      if (!isFloor(x, y) || !isWall(x - 1, y)) continue;
      let width = 0;
      while (width < MIN_GAP_WIDTH && isFloor(x + width, y)) {
        width++;
      }
      if (width < MIN_GAP_WIDTH && isWall(x + width, y)) {
        gaps.push(`${x}-${x + width - 1}@${y}`);
      }
    }
  }
  return gaps;
}

describe.each(WILD_MAPS)('quái ở %s', (mapId, level) => {
  const { spawns, tiles } = MAPS[mapId];
  it('không con nào kẹt trong tường, lúc hiện ra lẫn lúc giao chiến', () => {
    const game = createFarmHero(level % 2 ? 'kiem' : 'phap', level, mapId, 3);
    for (let round = 0; round < 25; round++) {
      respawnAll(game);
      for (const mob of game.mobs) {
        expect(isInsideWall(tiles, mob), describeMob(mob)).toBe(false);
      }
    }
    for (const spawn of spawns) {
      for (const [x, y] of awkwardSpotsAround(spawn)) {
        lureNest(game, spawn, x, y);
      }
    }
  });
  it('không có khe hẹp giữa hai vách, và đủ quái so với bề dài', () => {
    expect(findNarrowGaps(tiles)).toEqual([]);
    const mobCount = spawns.reduce((sum, spawn) => sum + spawn.count, 0);
    expect(mobCount / tiles.w).toBeGreaterThan(0.15);
    expect(tiles.w).toBeLessThanOrEqual(MAX_MAP_WIDTH);
  });
});
