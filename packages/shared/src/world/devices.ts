/** Cơ quan trên bản đồ: ai bấm E thì cả khu cùng thấy đổi, khác với vật nhiệm vụ là của riêng từng người. */
import type { MapDef, Prop } from '../content/maps/map-types';
import type { PropKind } from '../core/types';
import { pickUp } from '../game/carrying';
import type { Game } from '../game/game';
import type { World } from './world';

export type DeviceKind = Extract<PropKind, 'lure_lamp' | 'furnace' | 'beacon' | 'shell'>;
export interface Device {
  prop: Prop;
  kind: DeviceKind;
  /** Còn sáng bấy nhiêu giây. */
  litTimer: number;
  /** Bấy nhiêu giây nữa mới dùng lại được. */
  waitTimer: number;
}

/** Không ai sà vào thì đèn mồi tự tắt, đợi một lát là thắp lại được. */
const LURE_SECONDS = 9;
const LURE_RETRY_SECONDS = 5;
const FURNACE_WAIT = 1.5;

interface DeviceDef {
  startsLit?: true;
  /** Đang sáng mới bấm được, như vỏ sò có ngọc. Bỏ trống là đang tắt mới bấm được, như cây đèn. */
  usedWhenLit?: true;
  use(device: Device, player: Game): void;
}
const DEVICE_DEFS: Record<DeviceKind, DeviceDef> = {
  lure_lamp: {
    use(device) {
      device.litTimer = LURE_SECONDS;
      device.waitTimer = LURE_SECONDS + LURE_RETRY_SECONDS;
    },
  },
  furnace: {
    use(device, player) {
      device.waitTimer = FURNACE_WAIT;
      pickUp(player, 'iron');
    },
  },
  beacon: {
    startsLit: true,
    use(device) {
      device.litTimer = Infinity;
    },
  },
  shell: {
    usedWhenLit: true,
    use(device, player) {
      device.litTimer = 0;
      pickUp(player, 'pearl');
    },
  },
};
const isDeviceKind = (kind: PropKind): kind is DeviceKind => Object.hasOwn(DEVICE_DEFS, kind);

export const createDevices = ({ props }: MapDef): Device[] =>
  props.flatMap(prop =>
    isDeviceKind(prop.kind)
      ? [{ prop, kind: prop.kind, litTimer: DEVICE_DEFS[prop.kind].startsLit ? Infinity : 0, waitTimer: 0 }]
      : [],
  );
export const isLit = ({ litTimer }: Device) => litTimer > 0;
/** Bấm được ngay lúc này. */
export const isReady = (device: Device) =>
  device.waitTimer <= 0 && isLit(device) === !!DEVICE_DEFS[device.kind].usedWhenLit;
export const findDevice = (world: World, kind: DeviceKind) => world.devices.find(device => device.kind === kind);

/** Trả về vật này có phải cơ quan không. */
export function useDevice(player: Game, prop: Prop): boolean {
  const device = player.world.devices.find(candidate => candidate.prop === prop);
  if (!device) return false;
  if (!isReady(device)) return true;
  DEVICE_DEFS[device.kind].use(device, player);
  player.world.emit({ type: 'device', prop });
  return true;
}
export function lightUp(device: Device, seconds: number) {
  device.litTimer = seconds;
}
/** Tắt đèn, bấy nhiêu giây nữa mới thắp lại được. */
export function putOut(device: Device, waitSeconds: number) {
  device.litTimer = 0;
  device.waitTimer = waitSeconds;
}
export function tickDevices({ devices }: World, dt: number) {
  for (const device of devices) {
    device.litTimer = Math.max(0, device.litTimer - dt);
    device.waitTimer = Math.max(0, device.waitTimer - dt);
  }
}
