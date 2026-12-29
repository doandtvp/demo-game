/** Ảo ảnh của Tả Sứ: vật giả đứng yên chờ bị đánh nhầm, bóng trùm cũ lặp lại đúng một chiêu. Hắn lộ mặt là tan hết. */
import type { MobId } from '../../core/types';
import { isHiding } from '../entities';
import type { Mob } from '../entities';
import type { World } from '../world';
import { bloodGuardian, BLOOD_PILLARS } from './blood-guardian';
import { faceToward, fall, windUp } from './shared';
import type { MobBehavior } from './shared';
import { FALLING_SWORDS, swordDragon } from './sword-dragon';
import { startPounce, wolfKing } from './wolf-king';

/** Bóng cũ ra chiêu xong thì nghỉ thêm bấy nhiêu giây. */
const ECHO_GAP = 1.3;

/** Mỗi bóng giữ một chiêu: cách bắt đầu ghi ở đây, còn lại đi theo đúng cách đánh của trùm cũ. */
const ECHOES: Partial<Record<MobId, { original: MobBehavior; begin: MobBehavior }>> = {
  lang_vuong: { original: wolfKing, begin: (world, mob, { target }) => startPounce(world, mob, target.motion.x) },
  giao_long: { original: swordDragon, begin: (_world, mob) => windUp(mob, 0.8, FALLING_SWORDS) },
  huyet_phap: { original: bloodGuardian, begin: (_world, mob) => windUp(mob, 0.9, BLOOD_PILLARS) },
};

export const echo: MobBehavior = (world, mob, turn) => {
  if (!world.mobs.some(isHiding)) return vanish(world, mob);
  const { original, begin } = ECHOES[mob.def.echoOf!]!;
  const isBusy = () => mob.state === 'wind' || mob.state === 'act' || mob.state === 'rest';
  if (isBusy()) {
    original(world, mob, turn);
    if (!isBusy()) {
      mob.stateTimer = ECHO_GAP;
    }
    return;
  }
  fall(world, mob, turn.dt);
  faceToward(mob, turn.dx);
  if (mob.stateTimer <= 0) {
    begin(world, mob, turn);
  }
};

export const decoy: MobBehavior = (world, mob) => {
  if (!world.mobs.some(isHiding)) {
    vanish(world, mob);
  }
};

function vanish(world: World, mob: Mob) {
  mob.state = 'dead';
  world.emit({ type: 'effect', effect: 'smoke', x: mob.body.x, y: mob.body.y - mob.body.h / 2 });
}
