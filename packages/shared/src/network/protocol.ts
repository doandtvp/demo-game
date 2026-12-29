/** Hằng số và định dạng gói tin chung cho máy chủ và máy khách. */
import { MAPS } from '../content/maps/maps';
import { MOBS } from '../content/mobs/mobs';
import { QUESTS } from '../content/quests/quests';
import { makeMotion } from '../core/physics';
import type { Motion } from '../core/physics';
import type { Character, ClassId, MapId, MobId, MobState } from '../core/types';
import type { EventOf, GameEvent } from '../game/game-events';
import type { DungeonView } from '../world/dungeon';
import type { Hazard, HoldKind, Shot } from '../world/entities';

/** Đổi số này khi đổi định dạng gói tin, để máy khách cũ được báo tải lại trang. */
export const PROTOCOL_VERSION = 10;

export const SNAPSHOT_INTERVAL_TICKS = 3;

export const INPUT_INTERVAL_TICKS = 2;

export const MAP_IDS = Object.keys(MAPS) as MapId[];

export const MOB_IDS = Object.keys(MOBS) as MobId[];

export const MOB_STATES: MobState[] = ['idle', 'chase', 'wind', 'act', 'rest', 'dead'];

export const SHOT_KINDS: Shot['kind'][] = [
  'orb',
  'slash',
  'fire',
  'venom',
  'gust',
  'dark',
  'lance',
  'fox',
  'web',
  'blood',
  'moon',
  'crack',
  'arrow',
  'seeker',
  'pin',
  'pierce',
  'sun',
  'note',
  'wave',
  'star',
  'iron',
  'feather',
  'shard',
  'bubble',
  'pearl',
  'flute',
];

export const HOLD_KINDS: HoldKind[] = ['ice', 'stun', 'pin', 'sleep', 'chain'];

export const HAZARD_KINDS: Hazard['kind'][] = [
  'bolt',
  'slam',
  'sword',
  'spike',
  'blood',
  'blast',
  'fire',
  'flood',
  'powder',
  'spout',
  'tail',
  'acid',
  'tear',
];

export const DROP_KINDS = ['gold', 'stone', 'hp', 'mp', 'item'] as const;

const MOTION_FIELDS = [
  'x',
  'y',
  'vx',
  'vy',
  'onGround',
  'dropTimer',
  'wallSide',
  'face',
  'airJumpsLeft',
  'coyoteTimer',
  'jumpBuffer',
  'dashTimer',
  'dashDirection',
  'dashCooldown',
  'flying',
] as const;

export const packMotion = (motion: Motion) =>
  MOTION_FIELDS.map(field => (typeof motion[field] === 'boolean' ? +motion[field] : (motion[field] as number)));

export function unpackMotion(a: number[]): Motion {
  const motion = makeMotion(0, 0) as unknown as Record<string, unknown>;
  MOTION_FIELDS.forEach((field, i) => {
    motion[field] = field === 'onGround' || field === 'flying' ? !!a[i] : a[i];
  });
  return motion as unknown as Motion;
}

export interface PlayerAct {
  playerId: number;
  code: number;
  value: number;
}

export interface PlayerInfo {
  id: number;
  name: string;
  classId: ClassId;
  level: number;
  robeTier: number;
  weaponTier: number;
  partyId: string;
  characterId: number;
}

/**
 * Ảnh chụp trạng thái, gửi hai mươi lần mỗi giây nên khóa chỉ một chữ và mỗi vật là một dòng số.
 * Thứ tự cột do các hàm pack… trong snapshot-writer.ts định ra, chỗ đọc phải khớp.
 */
export interface Snapshot {
  /** Nhịp của máy chủ. */
  t: number;
  /** Phím bấm gần nhất của người nhận đã được xử lý. */
  a: number;
  /** Bản đồ: vị trí trong MAP_IDS. */
  m: number;
  /** Chuyển động của người nhận. */
  me: number[];
  /** Máu, linh lực và các đồng hồ đếm ngược của người nhận. */
  v: number[];
  /** Quái nhìn thấy được. */
  b: number[][];
  /** Người chơi khác nhìn thấy được. */
  p: number[][];
  /** Đạn của người khác và của quái. */
  s: number[][];
  /** Vùng đỏ sắp nổ. */
  h: number[][];
  /** Đồ rơi của người nhận. */
  d: number[][];
  /** Sự kiện vừa xảy ra. */
  e?: unknown[];
  /** Những trường của nhân vật vừa đổi. */
  c?: Partial<Character>;
  /** Tên và trang phục của người vừa gặp hoặc vừa thay đồ. */
  w?: PlayerInfo[];
  /** Động tác của người khác: [người, ACT_CODES, giá trị]. */
  x?: number[][];
  /** Thiên kiếp: [đợt, giây còn lại, đã thắng]. */
  T?: [number, number, number] | 0;
  /** Bí cảnh. */
  D?: DungeonView;
  /** Cơ quan của bản đồ, theo thứ tự đặt: [đang sáng, bấy nhiêu giây nữa mới dùng lại được]. */
  u?: [number, number][];
}

/** Rút gọn sự kiện: nhiệm vụ và đồ vật có sẵn ở máy khách nên chỉ gửi mã. */
export function packEvent(event: GameEvent): PackedEvent {
  if (event.type === 'reward') return { ...event, result: { ...event.result, quest: event.result.quest.id } };
  if (event.type === 'prop' || event.type === 'secret' || event.type === 'device') {
    return { ...event, prop: event.prop.id };
  }
  if (event.type === 'damage' || event.type === 'miss' || event.type === 'effect' || event.type === 'die') {
    return { ...event, x: Math.round(event.x), y: Math.round(event.y) };
  }
  return event;
}

/** Sự kiện trên đường truyền: chỗ nào đã rút gọn thì là mã, các loại khác giữ nguyên. */
type PackedEvent =
  | { type: 'reward'; result: Omit<EventOf<'reward'>['result'], 'quest'> & { quest: string } }
  | (Omit<EventOf<'prop'>, 'prop'> & { prop: string })
  | (Omit<EventOf<'secret'>, 'prop'> & { prop: string })
  | (Omit<EventOf<'device'>, 'prop'> & { prop: string })
  | Exclude<GameEvent, { type: 'reward' | 'prop' | 'secret' | 'device' }>;

export function unpackEvent(raw: unknown): GameEvent {
  const event = raw as PackedEvent;
  if (event.type === 'reward') {
    const quest = QUESTS.find(({ id }) => id === event.result.quest)!;
    return { ...event, result: { ...event.result, quest } };
  }
  if (event.type === 'prop' || event.type === 'secret' || event.type === 'device') {
    const prop = Object.values(MAPS)
      .flatMap(map => map.props)
      .find(({ id }) => id === event.prop)!;
    return { ...event, prop };
  }
  return event;
}

/** Các cờ gói trong một số, đi kèm mỗi con quái. Ba bit đầu là trạng thái. */
export const MOB_FLAGS = {
  stateMask: 7,
  facingRight: 1 << 3,
  aggressive: 1 << 4,
  rooted: 1 << 5,
  slowed: 1 << 6,
  burning: 1 << 7,
  hurt: 1 << 8,
  spawning: 1 << 9,
  enraged: 1 << 10,
  bleeding: 1 << 11,
  attackShift: 12,
  rankShift: 14,
  holdShift: 16,
  broken: 1 << 19,
} as const;
/** Các cờ đi kèm mỗi người chơi khác. */
export const PLAYER_FLAGS = {
  facingRight: 1 << 0,
  onGround: 1 << 1,
  flying: 1 << 2,
  dashing: 1 << 3,
  dead: 1 << 4,
  shielded: 1 << 5,
  boosted: 1 << 6,
  transformed: 1 << 7,
} as const;
/** Bật cờ nếu điều kiện đúng. */
export const flag = (on: boolean, bit: number) => (on ? bit : 0);
export const ACT_CODES = { swing: 1, cast: 2, dash: 3, airjump: 4, hurt: 5 } as const;
