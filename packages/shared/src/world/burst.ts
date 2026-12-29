/** Quái vỡ ra khi ngã: giáp rạn một lúc cho người đứng gần kịp lùi, rồi mảnh vỡ bắn tỏa lên hình quạt. */
import type { Mob } from './entities';
import { fireMobShot } from './mob-ai/shared';
import type { World } from './world';

const SHARD_SPEED = 170;
const SHARD_LIFE = 0.7;

export function shatter(world: World, mob: Mob) {
  if (!mob.def.burst) return;
  const { shards, delay, power } = mob.def.burst;
  const { x, y, h } = mob.body;
  world.emit({ type: 'effect', effect: 'crackle', x, y, radius: h });
  world.schedule(delay, () => {
    for (let index = 0; index < shards; index++) {
      const angle = (-Math.PI * index) / (shards - 1);
      const damage = mob.stats.atk * power;
      fireMobShot(world, mob, 'shard', angle, SHARD_SPEED, { life: SHARD_LIFE, radius: 5, damage });
    }
  });
}
