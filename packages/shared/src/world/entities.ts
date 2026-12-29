/** Những thứ sống trong một khu: quái, đạn, vùng nguy hiểm, đồ rơi. */
import { MOBS } from '../content/mobs/mobs';
import type { MobAi, MobDef } from '../content/mobs/mob-types';
import { makeBody } from '../core/physics';
import type { Body } from '../core/physics';
import type { Item, MobId, MobState, Rank } from '../core/types';
import type { CarriedKind } from '../game/carrying';
import type { Game } from '../game/game';
import type { WorldEffectName } from '../game/game-events';
import type { MobStats } from './mob-stats';

/** Vết thương mất máu dần, mỗi giây một nhịp. */
export interface Wound {
  timer: number;
  damage: number;
  owner?: Game;
}

/** Bị giữ chân kiểu nào: đóng băng, choáng, bị tên ghim, ngủ, xích trói. Ngủ thì trúng đòn là tỉnh. */
export type HoldKind = 'ice' | 'stun' | 'pin' | 'sleep' | 'chain';

export interface Mob {
  id: number;
  type: MobId;
  def: MobDef;
  stats: MobStats;
  hp: number;
  body: Body;
  prevX: number;
  prevY: number;
  face: 1 | -1;
  minX: number;
  maxX: number;
  homeY: number;
  state: MobState;
  stateTimer: number;
  aggressive: boolean;
  /** Đứng im không làm gì được. */
  rootTimer: number;
  heldBy: HoldKind;
  slowTimer: number;
  burn: Wound;
  bleed: Wound;
  /** Trùm vừa bị khống chế: không đứng im mà hở thế thủ. */
  brokenTimer: number;
  /** Đang bị khiêu khích: chỉ đánh người này. */
  tauntTimer: number;
  tauntedBy?: Game;
  rank: Rank;
  /** Cấp thật: bí cảnh nâng theo người vào. */
  level: number;
  hurtTimer: number;
  respawnTimer: number;
  /** Trùm còn dưới nửa máu. */
  enraged: boolean;
  /** Đang dạo về bên nào, 0 là đứng nghỉ. */
  patrolDirection: -1 | 0 | 1;
  /** Số ngẫu nhiên cố định, để cả bầy không bay nhịp nhàng y như nhau. */
  seed: number;
  /** Đồng hồ phụ của từng cách đánh: nhịp chém lặp, hơi thở, thời gian xoay người. */
  behaviorTimer: number;
  /** Hồi chiêu riêng và chiêu đang chọn của thủ lĩnh, trùm. */
  specialCooldown: number;
  moveIndex: number;
  /** Chết là hết, không mọc lại. */
  noRespawn: boolean;
  /** Đàn em của con nào. */
  leaderId: number;
  /** Có bị giữ quanh ổ không. */
  leashed: boolean;
  leapFromX: number;
  leapToX: number;
  leapToY: number;
  /** Đòn đang vận, mỗi cách đánh tự đánh số; đòn thường là 0. */
  attackIndex: number;
  /** Cú lao này đã trúng ai chưa. */
  hasRammed: boolean;
  /** Máu lúc bắt đầu vận đòn, với đòn có thể bị đánh cho hỏng. */
  hpBeforeWindUp: number;
  /** Trùm đánh nhiều chặng: đã qua mấy chặng. */
  phase: number;
  spawnTimer: number;
  /** Sát thương từng người đã gây, để chọn mục tiêu và chia thưởng. */
  threat: Map<Game, number>;
  /** Độ trễ của người đang bị nhắm, tính bằng giây. */
  reactionDelay?: number;
}

/** Thủ lĩnh to gấp mấy lần đồng loại. */
export const RANK_SIZE = [1, 1.3, 1.7] as const;
/** Loài bay: không chịu trọng lực, không cần nền đất. */
const FLYING_KINDS = new Set<MobAi>(['fly', 'bomb', 'dust', 'moth', 'rooster']);
export const isFlying = (mob: { def: MobDef }) => FLYING_KINDS.has(mob.def.ai);
/** Đang lặn dưới nước: không thấy, không đánh trúng. */
const isSubmerged = ({ def, state }: Pick<Mob, 'def' | 'state'>) => def.ai === 'island' && state === 'act';
/** Số trong `attackIndex` lúc Tả Sứ đang giả làm một món đồ, và lúc hắn vừa bị lôi ra. */
export const ENVOY_HIDDEN = 3;
/** Trùm đang giả làm một món đồ trong cảnh: đánh trúng được, nhưng không ai chỉ ra cho. */
export const isHiding = ({ def, state, attackIndex }: Pick<Mob, 'def' | 'state' | 'attackIndex'>) =>
  def.ai === 'envoy' && state === 'act' && attackIndex === ENVOY_HIDDEN;
/** Đánh xuyên qua, không trúng gì: bóng cũ và con đang lặn. */
export const isUntouchable = (mob: Mob) => mob.def.illusion === 'echo' || isSubmerged(mob);
/** Tự ngắm có chọn con này không. Vật giả và kẻ đang trốn thì phải tự mình nhìn ra. */
export const isAimable = (mob: Mob) => !mob.def.illusion && !isHiding(mob);
/** Bản sao của chính người chơi: tâm ma trong thiên kiếp và kẻ canh đầu ruộng. */
export const isHeartDemon = ({ def }: Pick<Mob, 'def'>) => def.ai === 'shadow' || def.ai === 'mirror';
/** Nặng quá không kéo nổi: thủ lĩnh và trùm. */
export const isTooHeavy = (mob: Pick<Mob, 'rank' | 'def'>) => mob.rank === 2 || !!mob.def.boss;

export function createMob(
  base: Pick<Mob, 'id' | 'type' | 'rank' | 'level' | 'stats'> & { x: number; y: number } & Partial<Mob>,
): Mob {
  const { x, y, ...given } = base;
  const def = MOBS[base.type];
  const size = RANK_SIZE[base.rank];
  return {
    def,
    hp: base.stats.hp,
    body: makeBody(x, y, def.w * size, def.h * size),
    prevX: x,
    prevY: y,
    face: 1,
    minX: 0,
    maxX: 0,
    homeY: y,
    state: 'idle',
    stateTimer: 0,
    aggressive: false,
    rootTimer: 0,
    heldBy: 'ice',
    slowTimer: 0,
    burn: { timer: 0, damage: 0 },
    bleed: { timer: 0, damage: 0 },
    brokenTimer: 0,
    tauntTimer: 0,
    specialCooldown: 0,
    moveIndex: 0,
    noRespawn: false,
    leaderId: 0,
    leashed: true,
    hurtTimer: 0,
    respawnTimer: 0,
    enraged: false,
    patrolDirection: 0,
    seed: 0,
    behaviorTimer: 0,
    leapFromX: 0,
    leapToX: 0,
    leapToY: 0,
    attackIndex: 0,
    hasRammed: false,
    hpBeforeWindUp: 0,
    phase: 0,
    spawnTimer: 0,
    threat: new Map(),
    ...given,
  };
}

export interface Shot {
  id: number;
  kind:
    | 'orb'
    | 'slash'
    | 'fire'
    | 'venom'
    | 'gust'
    | 'dark'
    | 'lance'
    | 'fox'
    | 'web'
    | 'blood'
    | 'moon'
    | 'crack'
    | 'arrow'
    | 'seeker'
    | 'pin'
    | 'pierce'
    | 'sun'
    | 'note'
    | 'wave'
    | 'star'
    | 'iron'
    | 'feather'
    | 'shard'
    | 'bubble'
    | 'pearl'
    | 'flute';
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  radius: number;
  fromPlayer: boolean;
  /** Đạn của người chơi: hệ số nhân với công lực của họ. */
  damageMultiplier: number;
  /** Đạn của quái: sát thương. */
  damage: number;
  /** Đạn của quái: trừ thẳng bấy nhiêu phần máu tối đa, bỏ qua phòng thủ. */
  hpFraction: number;
  level: number;
  accuracy: number;
  targetId: number;
  hitIds: number[];
  piercing: boolean;
  owner?: Game;
  source?: Mob;
  /** Đạn của người chơi khác, chỉ để nhìn. */
  visualOnly?: boolean;
  /** Trúng thì chậm chân bấy nhiêu giây. */
  slowTime?: number;
  /** Đạn của người chơi: ghim chân con trúng tên bấy nhiêu giây. */
  pinSeconds?: number;
  /** Đạn của người chơi: lực đẩy lùi. */
  knock?: number;
  /** Chắc chắn chí mạng. */
  isSureCrit?: boolean;
  /** Đòn thường, bắn trúng thì có phái được tích điểm. */
  isBasic?: boolean;
  /** Chạy sát đất, hết đất là tắt. */
  hugsGround?: boolean;
  /** Món đồ người chơi vừa ném đi, xem game/carrying.ts. */
  thrown?: CarriedKind;
}

export const createShot = (
  base: Pick<Shot, 'id' | 'kind' | 'x' | 'y' | 'vx' | 'vy' | 'life' | 'radius'> & Partial<Shot>,
): Shot => ({
  fromPlayer: false,
  damageMultiplier: 0,
  damage: 0,
  hpFraction: 0,
  level: 0,
  accuracy: 0,
  targetId: 0,
  hitIds: [],
  piercing: false,
  ...base,
});

/** Vùng nguy hiểm: báo trước một lúc rồi giáng xuống. */
export interface Hazard {
  id: number;
  kind:
    | 'bolt'
    | 'slam'
    | 'sword'
    | 'spike'
    | 'blood'
    | 'blast'
    | 'fire'
    | 'flood'
    | 'powder'
    | 'spout'
    | 'tail'
    | 'acid'
    | 'tear';
  x: number;
  y: number;
  w: number;
  h: number;
  timer: number;
  duration: number;
  hpFraction: number;
  damage: number;
  level: number;
  done: boolean;
  /** Giáng xuống rồi còn cháy, còn ngập bấy nhiêu giây, mỗi nhịp trúng nhẹ bằng `lingerPower` lần đầu. */
  linger: number;
  lingerPower: number;
  strikeCount: number;
  source?: Mob;
  slowTime?: number;
  /** Hình lúc giáng xuống, nếu khác hình thường của loại này. */
  look?: { effect: WorldEffectName; radius: number };
}

export const createHazard = (
  base: Pick<Hazard, 'id' | 'kind' | 'x' | 'y' | 'w' | 'h' | 'timer'> & Partial<Hazard>,
): Hazard => ({
  duration: base.timer,
  hpFraction: 0,
  damage: 0,
  level: 0,
  done: false,
  linger: 0,
  lingerPower: 0.4,
  strikeCount: 0,
  ...base,
});

/** Lửa còn cháy, nước còn đọng thì chỉ ngang gối: nhảy lên là khỏi dính. */
const LINGER_HEIGHT = 40;
/** Vùng này đang với cao tới đâu tính từ mặt đất. */
export const hazardHeight = ({ timer, h }: Pick<Hazard, 'timer' | 'h'>) => (timer > 0 ? h : Math.min(h, LINGER_HEIGHT));

/** Đứng đây có dính vùng này không, tính cả `margin` cho kịp bước ra. */
export const threatens = (hazard: Hazard, at: { x: number; y: number }, margin = 12) =>
  Math.abs(hazard.x - at.x) < hazard.w / 2 + margin && at.y > hazard.y - hazardHeight(hazard) && at.y < hazard.y + 60;

export interface Drop {
  id: number;
  kind: 'gold' | 'stone' | 'hp' | 'mp' | 'item';
  amount: number;
  item?: Item;
  body: Body;
  age: number;
}
