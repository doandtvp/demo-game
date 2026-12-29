/** Biết lúc nào nên thắp đèn mồi, lấy sắt nung, nhặt lệ ngọc, thắp lại hải đăng. Con quái nào không cần thì không có trong bảng. */
import type { MobAi } from '../content/mobs/mob-types';
import { TILE } from '../core/physics';
import { THROW_RANGE } from '../game/carrying';
import type { CarriedKind } from '../game/carrying';
import type { Game } from '../game/game';
import { findDevice, isLit, isReady } from '../world/devices';
import type { Device } from '../world/devices';
import type { Mob } from '../world/entities';
import { canSwallow } from '../world/mob-ai/fish-head';

/** Đứng ném thì cách con quái chừng này: quá tầm đòn của nó mà vẫn trong tầm ném. */
const THROW_DISTANCE: Record<CarriedKind, number> = { iron: THROW_RANGE - 45, pearl: 130 };
/** Ngọc sáng xa hơn chừng này thì thôi, tới nơi nó cũng tan mất. */
const PEARL_REACH = 260;

const distanceTo = ({ prop }: Device, x: number) => Math.abs(prop.x * TILE + TILE / 2 - x);
const nearestReady = (devices: Device[], x: number): Device | undefined =>
  devices.filter(isReady).sort((a, b) => distanceTo(a, x) - distanceTo(b, x))[0];

type DevicePlan = (game: Game, mob: Mob) => Device | undefined;
const PLANS: Partial<Record<MobAi, DevicePlan>> = {
  /** Đang bay thì thắp ngọn đèn gần nhất còn thắp được. */
  moth({ world, motion }, { state, body, homeY }) {
    const lamps = world.devices.filter(({ kind }) => kind === 'lure_lamp');
    const isAloft = state !== 'rest' && state !== 'act' && body.y < homeY - TILE;
    if (!isAloft || lamps.some(isLit)) return undefined;
    return nearestReady(lamps, motion.x);
  },
  /** Luôn có sẵn sắt nung trên tay để chờ nó há miệng. */
  fishHead({ world, carrying }, { state }) {
    const furnace = findDevice(world, 'furnace');
    return !carrying && state !== 'rest' && furnace && isReady(furnace) ? furnace : undefined;
  },
  weep({ world, motion, carrying }) {
    if (carrying) return undefined;
    const isNear = (device: Device) => distanceTo(device, motion.x) < PEARL_REACH;
    return nearestReady(world.devices.filter(({ kind }) => kind === 'shell').filter(isNear), motion.x);
  },
  rooster({ world }) {
    const beacon = findDevice(world, 'beacon');
    return beacon && !isLit(beacon) ? beacon : undefined;
  },
};

/** Cơ quan nên bấm ngay lúc này để đánh con quái này, bỏ trống là cứ đánh như thường. */
export const deviceToUse = (game: Game, mob: Mob): Device | undefined => PLANS[mob.def.ai]?.(game, mob);

/** Đang cầm đồ để ném: nên đứng ở hoành độ nào, và ném được ngay chưa. */
export function throwingStance({ motion, carrying }: Game, mob: Mob): { x: number; canThrow: boolean } {
  const side = motion.x < mob.body.x ? -1 : 1;
  const x = mob.body.x + side * (mob.body.w / 2 + THROW_DISTANCE[carrying!]);
  const gap = Math.abs(mob.body.x - motion.x) - mob.body.w / 2;
  return { x, canThrow: (carrying !== 'iron' || canSwallow(mob)) && gap < THROW_RANGE };
}
