/** Biết lúc nào nên thắp đèn mồi, lấy sắt nung, thắp lại hải đăng. Con quái nào không cần thì không có trong bảng. */
import type { MobAi } from '../content/mobs/mob-types';
import { TILE } from '../core/physics';
import { THROW_RANGE } from '../game/carrying';
import type { Game } from '../game/game';
import { findDevice, isLit, isReady } from '../world/devices';
import type { Device } from '../world/devices';
import type { Mob } from '../world/entities';
import { canSwallow } from '../world/mob-ai/fish-head';

/** Đứng ném thì cách con quái chừng này: quá tầm nó đớp mà vẫn trong tầm ném. */
const THROW_DISTANCE = THROW_RANGE - 45;

type DevicePlan = (game: Game, mob: Mob) => Device | undefined;
const PLANS: Partial<Record<MobAi, DevicePlan>> = {
  /** Đang bay thì thắp ngọn đèn gần nhất còn thắp được. */
  moth({ world, motion }, { state, body, homeY }) {
    const lamps = world.devices.filter(({ kind }) => kind === 'lure_lamp');
    const isAloft = state !== 'rest' && state !== 'act' && body.y < homeY - TILE;
    if (!isAloft || lamps.some(isLit)) return undefined;
    const distanceTo = ({ prop }: Device) => Math.abs(prop.x * TILE + TILE / 2 - motion.x);
    return lamps.filter(isReady).sort((a, b) => distanceTo(a) - distanceTo(b))[0];
  },
  /** Luôn có sẵn sắt nung trên tay để chờ nó há miệng. */
  fishHead({ world, carrying }, { state }) {
    const furnace = findDevice(world, 'furnace');
    return !carrying && state !== 'rest' && furnace && isReady(furnace) ? furnace : undefined;
  },
  rooster({ world }) {
    const beacon = findDevice(world, 'beacon');
    return beacon && !isLit(beacon) ? beacon : undefined;
  },
};

/** Cơ quan nên bấm ngay lúc này để đánh con quái này, bỏ trống là cứ đánh như thường. */
export const deviceToUse = (game: Game, mob: Mob): Device | undefined => PLANS[mob.def.ai]?.(game, mob);

/** Đang cầm đồ để ném: nên đứng ở hoành độ nào, và ném được ngay chưa. */
export function throwingStance({ motion }: Game, mob: Mob): { x: number; canThrow: boolean } {
  const side = motion.x < mob.body.x ? -1 : 1;
  const x = mob.body.x + side * (mob.body.w / 2 + THROW_DISTANCE);
  const gap = Math.abs(mob.body.x - motion.x) - mob.body.w / 2;
  return { x, canThrow: canSwallow(mob) && gap < THROW_RANGE };
}
