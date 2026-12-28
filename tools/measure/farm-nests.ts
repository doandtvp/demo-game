/**
 * Treo máy tới từng ổ quái: chỉ để lại một con trong ổ, in bao lâu thì đánh trúng và hạ được nó.
 * Tham số: <kiem|phap|the|cung|cam|anh> [bản đồ]
 * Ví dụ: measure/farm-nests phap van_hai
 */
import { AutoFarm, DEFAULT_FARM_OPTIONS, MAPS, MOBS, TILE } from '@ctl/shared';
import type { ClassId, MapDef, MapId } from '@ctl/shared';
import { WILD_MAPS } from '../../packages/shared/test/helpers/wild-maps';
import { average, parseClassId } from '../lib/format';
import { createGearedBot } from '../lib/geared-hero';

const SEEDS = [1, 2, 3, 4, 5, 6];
const TIME_LIMIT_SECONDS = 90;

/** Số giây tới lúc đánh trúng và hạ được, thiếu là không làm được trong thời hạn. */
function measureNest(classId: ClassId, map: MapId, level: number, spawn: MapDef['spawns'][number], seed: number) {
  const { entrance } = MAPS[map];
  const { game } = createGearedBot({ classId, level, seed, map, x: entrance.x, y: entrance.y });
  const farm = new AutoFarm(game, { ...DEFAULT_FARM_OPTIONS, huntElites: true, huntLeaders: true });
  const target = game.mobs.find(
    mob => mob.type === spawn.mob && mob.homeY === spawn.y * TILE && mob.minX === spawn.x0 * TILE,
  )!;
  game.world.mobs = [target];
  let hitAt: number | undefined;
  for (let tick = 0; tick < TIME_LIMIT_SECONDS * 60; tick++) {
    game.tick(farm.step(game));
    game.character.hp = game.stats.hp;
    game.drainEvents();
    if (target.hp < target.stats.hp) {
      hitAt ??= tick / 60;
    }
    if (target.state === 'dead') return { hitAt, killedAt: tick / 60 };
  }
  return { hitAt };
}

export default function measureFarmNests(classText = 'kiem', onlyMap = '') {
  const classId = parseClassId(classText);
  const isDefined = (value: number | undefined) => value !== undefined;
  const formatAverage = (times: number[]) => (times.length ? `${average(times).toFixed(0)}s` : '-');
  for (const [map, level] of WILD_MAPS.filter(([id]) => !onlyMap || id === onlyMap)) {
    for (const spawn of MAPS[map].spawns.filter(({ questId }) => !questId)) {
      const results = SEEDS.map(seed => measureNest(classId, map, level, spawn, seed));
      const kills = results.map(({ killedAt }) => killedAt).filter(isDefined);
      const missed = SEEDS.length - kills.length;
      console.log(
        `${map.padEnd(9)} ${MOBS[spawn.mob].name.padEnd(18)} cột ${spawn.x0}-${spawn.x1} hàng ${spawn.y}: ` +
          `trúng sau ${formatAverage(results.map(({ hitAt }) => hitAt).filter(isDefined))}, ` +
          `hạ sau ${formatAverage(kills)}${missed ? `  KHÔNG HẠ ĐƯỢC ${missed}/${SEEDS.length}` : ''}`,
      );
    }
  }
}
