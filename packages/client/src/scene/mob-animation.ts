import {
  ENVOY_HIDDEN,
  ENVOY_NOTES,
  FISH_CHOKE,
  FISH_GAPE,
  FISH_SPRAY,
  HEART_ACID,
  HEART_BEAT,
  HEART_DEMON_ULTIMATE,
  ISLAND_DIVE,
  ISLAND_EMERGE,
  isFlying,
  MIRROR_CALM,
  MOBS,
  MOTH_LURED,
  PHYSICS,
  QUEEN_SOOTHED,
  QUEEN_WEEP,
  ROOSTER_CROW,
  ROOSTER_DIVE,
  SINGER_SONG,
} from '@ctl/shared';
import type { ClassId, Mob, MobAi } from '@ctl/shared';
import { heroFrameAt } from '../art/characters/hero/hero-clips';
import type { MobClip } from '../art/mobs/mob-art';
import type { MobSheet } from '../art/mobs/mob-sheets';

/** Máy trạng thái chọn khung hình của quái theo việc nó đang làm. */
export interface MobAnimation {
  /** Trạng thái ở khung hình trước, để biết lúc nào vừa đổi. */
  state: Mob['state'];
  stateTime: number;
  /** Đoạn hoạt ảnh diễn một lần đang chạy, null là đang đi hoặc đứng yên. */
  action: MobClip | null;
  actionTime: number;
  /** Diễn ngược từ khung cuối: hòn đảo thò đầu thò chân ra. */
  isBackward: boolean;
  walkCycle: number;
  idleCycle: number;
  lastHurtTimer: number;
}
export const createMobAnimation = (state: Mob['state']): MobAnimation => ({
  state,
  stateTime: 0,
  action: null,
  actionTime: 0,
  isBackward: false,
  walkCycle: Math.random(),
  idleCycle: Math.random(),
  lastHurtTimer: 0,
});

/** Những đoạn phải diễn cho trọn dù quái đã đổi trạng thái. */
const UNINTERRUPTIBLE: (MobClip | null)[] = ['hurt', 'howl', 'act', 'tail'];

/** Quái lao hoặc nhảy tới: dừng lại là đứng khựng ngay, bụi tung lên dưới chân. */
const LUNGING_AIS: MobAi[] = ['charge', 'guard', 'leap', 'lunge'];
/** Đánh xong thì kẹt nguyên thế đó cho tới hết lúc nghỉ: càng cua cắm trong cát, cá mắc cạn. */
const STUCK_CLIPS: Partial<Record<MobAi, MobClip>> = { pincer: 'act', lunge: 'tail' };
export const hasJustLanded = (animation: MobAnimation, mob: Mob) =>
  animation.state === 'act' && mob.state !== 'act' && LUNGING_AIS.includes(mob.def.ai);

/** Bóng của trùm cũ diễn đúng điệu bộ của con trùm nó giả. */
export const fightingStyle = ({ def }: Mob): MobAi => (def.echoOf ? MOBS[def.echoOf].ai : def.ai);

export function playMobClip(animation: MobAnimation, clip: MobClip) {
  animation.action = clip;
  animation.actionTime = 0;
  animation.isBackward = false;
}

/** Rùa đảo đang giả làm hòn đảo, hoặc đang lặn: không hiện tên, không hiện vòng nhắm. */
export const isDisguised = ({ def, state }: Mob) => def.ai === 'island' && (state === 'idle' || state === 'act');

/** Rùa rụt cổ xong mới chìm, chìm dần trong bấy lâu; trồi lên thì rất nhanh. */
const SINK_DELAY = 0.45;
const SINK_SECONDS = 1.4;
const RISE_SECONDS = 0.22;
/** Phần thân đang chìm dưới nước: 0 là nổi hẳn, 1 là khuất hẳn. */
export function sunkFraction({ stateTime }: MobAnimation, { def, state, attackIndex }: Mob): number {
  if (def.ai !== 'island') return 0;
  if (state === 'act') return 1;
  if (state === 'wind' && attackIndex === ISLAND_DIVE) {
    return Math.max(0, Math.min(1, (stateTime - SINK_DELAY) / SINK_SECONDS));
  }
  return state === 'rest' && attackIndex === ISLAND_EMERGE ? Math.max(0, 1 - stateTime / RISE_SECONDS) : 0;
}

/** Đòn báo trước bằng điệu gầm, há miệng hay rướn cổ thay vì điệu lấy đà thường. */
const HOWLING_ATTACKS: Partial<Record<MobAi, number>> = {
  boss: 2,
  blood: 3,
  island: ISLAND_DIVE,
  fishHead: FISH_GAPE,
  heart: HEART_ACID,
  rooster: ROOSTER_CROW,
  sing: SINGER_SONG,
  weep: QUEEN_WEEP,
  envoy: ENVOY_NOTES,
};
/** Đoạn báo trước đòn đánh. Trùm có nhiều đòn nên mỗi đòn một điệu bộ. */
function windUpClip(mob: Mob): MobClip {
  const { attackIndex } = mob;
  const style = fightingStyle(mob);
  if (style === 'dragon') return attackIndex % 2 ? 'howl' : attackIndex === 2 ? 'tail' : 'wind';
  return HOWLING_ATTACKS[style] === attackIndex ? 'howl' : 'wind';
}

/** Mấy loài không nghỉ sau đòn này mà quay lại rình ngay: lấy đà xong vẫn phải diễn nốt cú đánh. */
const QUICK_ATTACKS: Partial<Record<MobAi, number>> = {
  moth: 0,
  fishHead: FISH_SPRAY,
  heart: HEART_BEAT,
  rooster: 0,
};
const strikesWithoutRest = ({ def, state, attackIndex }: Mob, previous: Mob['state']) =>
  previous === 'wind' && state === 'chase' && QUICK_ATTACKS[def.ai] === attackIndex;

/** Lúc quái nằm bẹp chịu đòn suốt quãng nghỉ: cháy cánh, nghẹn sắt nung, ngã sau cú bổ nhào, vừa bị vạch mặt. */
const DOWNED_ATTACKS: Partial<Record<MobAi, number | 'any'>> = {
  moth: MOTH_LURED,
  fishHead: FISH_CHOKE,
  rooster: 'any',
  weep: QUEEN_SOOTHED,
  envoy: ENVOY_HIDDEN,
};
function isDowned({ def, state, attackIndex }: Mob) {
  const attack = DOWNED_ATTACKS[def.ai];
  return state === 'rest' && (attack === 'any' || attack === attackIndex);
}
/** Ngã xuống một lần, rồi thoi thóp qua lại ở mấy khung cuối. */
const GASP_FRAMES = 4;
const GASP_FRAME_SECONDS = 0.11;
function downedFrame({ stateTime }: MobAnimation, { tail }: MobSheet['clips']) {
  const played = Math.floor((stateTime / tail.duration) * tail.frameCount);
  if (played < tail.frameCount) return tail.firstFrame + played;
  const step = Math.floor((stateTime - tail.duration) / GASP_FRAME_SECONDS) % (GASP_FRAMES * 2 - 2);
  return tail.firstFrame + tail.frameCount - 1 - (step < GASP_FRAMES ? step : GASP_FRAMES * 2 - 2 - step);
}

function onStateChange(animation: MobAnimation, mob: Mob, clips: MobSheet['clips']) {
  const { state: previous, action } = animation;
  const play = (clip: MobClip) => playMobClip(animation, clips[clip] ? clip : 'act');
  const landed = hasJustLanded(animation, mob);
  animation.state = mob.state;
  animation.stateTime = 0;
  if (mob.state === 'wind') {
    play(windUpClip(mob));
  } else if (mob.state === 'act') {
    if (keepsMoving(mob)) {
      animation.action = null;
    } else {
      play(clips.rush ? 'rush' : 'act');
    }
  } else if (mob.state === 'rest' && previous === 'wind') {
    if (action !== 'howl' && action !== 'tail') {
      play('act');
    }
  } else if (strikesWithoutRest(mob, previous)) {
    play('act');
  } else if (mob.def.ai === 'fishHead' && previous === 'act' && mob.state === 'chase') {
    snapShut(animation, clips.howl.duration);
  } else if (!UNINTERRUPTIBLE.includes(action)) {
    animation.action = null;
  }
  if (landed) {
    animation.action = null;
  }
  const stuckClip = STUCK_CLIPS[mob.def.ai];
  if (landed && stuckClip) {
    play(stuckClip);
  }
  if (mob.def.ai === 'island') {
    changeDisguise(animation, mob, previous);
  }
}
/** Đang ở trạng thái ra đòn mà thực ra chỉ là đi chuyển chỗ: biến đi, bay tới đèn, lượn trong bóng tối. */
const keepsMoving = ({ def, attackIndex }: Mob) =>
  def.ai === 'blink' || (def.ai === 'rooster' && attackIndex !== ROOSTER_DIVE);
/** Phần đầu của điệu há miệng diễn ngược là miệng vẫn mở to, bỏ qua để cú đớp sập xuống ngay. */
const OPEN_JAW_SHARE = 0.3;
function snapShut(animation: MobAnimation, duration: number) {
  playMobClip(animation, 'howl');
  animation.isBackward = true;
  animation.actionTime = duration * OPEN_JAW_SHARE;
}
/** Rùa đảo tỉnh dậy hay trồi lên thì thò đầu ra, hết giận thì rụt lại thành đảo. */
function changeDisguise(animation: MobAnimation, { state }: Mob, previous: Mob['state']) {
  const isWaking = state === 'rest' && (previous === 'idle' || previous === 'act');
  if (!isWaking && state !== 'idle') return;
  playMobClip(animation, 'howl');
  animation.isBackward = isWaking;
}

/** Khung của đoạn diễn một lần, null khi đã diễn xong. */
function actionFrame(animation: MobAnimation, mob: Mob, clips: MobSheet['clips'], dt: number): number | null {
  const clip = clips[animation.action!];
  const isHolding =
    ((animation.action === 'wind' || animation.action === 'howl') && mob.state === 'wind') ||
    (mob.state === 'rest' && animation.action === STUCK_CLIPS[mob.def.ai]);
  animation.actionTime += dt;
  const isPlaying = clip.loop ? mob.state === 'act' : isHolding || animation.actionTime < clip.duration;
  if (!isPlaying) return null;
  const played = Math.floor((animation.actionTime / clip.duration) * clip.frameCount);
  const frame = clip.loop ? played % clip.frameCount : Math.min(clip.frameCount - 1, played);
  return clip.firstFrame + (animation.isBackward ? clip.frameCount - 1 - frame : frame);
}

/** Mấy khung cuối của điệu rụt cổ đều là hòn đảo, chỉ khác nhịp cây lay và vàng lóe. */
const ISLAND_FRAMES = 3;
const ISLAND_FRAME_SECONDS = 0.45;
function islandFrame({ stateTime }: MobAnimation, { howl }: MobSheet['clips']) {
  const step = Math.floor(stateTime / ISLAND_FRAME_SECONDS) % (ISLAND_FRAMES * 2 - 2);
  const offset = step < ISLAND_FRAMES ? step : ISLAND_FRAMES * 2 - 2 - step;
  return howl.firstFrame + howl.frameCount - ISLAND_FRAMES + offset;
}

export function nextMobFrame(animation: MobAnimation, mob: Mob, clips: MobSheet['clips'], dt: number): number {
  if (mob.state !== animation.state) {
    onStateChange(animation, mob, clips);
  }
  if (mob.rootTimer > 0) return clips.idle.firstFrame;
  animation.stateTime += dt;
  if (mob.hurtTimer > 0 && animation.lastHurtTimer <= 0 && mob.type === 'moc_nhan') {
    playMobClip(animation, 'hurt');
  }
  animation.lastHurtTimer = mob.hurtTimer;
  if (isDowned(mob)) {
    animation.action = null;
    return downedFrame(animation, clips);
  }
  if (animation.action) {
    const frame = actionFrame(animation, mob, clips, dt);
    if (frame !== null) return frame;
    animation.action = null;
  }
  if (isDisguised(mob)) return islandFrame(animation, clips);
  const speed = Math.abs(mob.body.vx);
  if (speed > 4 || (isFlying(mob) && mob.state === 'chase')) {
    // bước chân khớp với tốc độ thật; con bay thì vỗ cánh đều
    const pace = isFlying(mob) ? 1 : Math.max(0.5, Math.min(2.4, (speed / Math.max(20, mob.def.speed)) * 1.15));
    animation.walkCycle += (dt * pace) / clips.walk.duration;
    return clips.walk.firstFrame + Math.floor((animation.walkCycle % 1) * clips.walk.frameCount);
  }
  animation.idleCycle += dt / clips.idle.duration;
  return clips.idle.firstFrame + Math.floor((animation.idleCycle % 1) * clips.idle.frameCount);
}

/** Kẻ trong ký ức đã thôi đánh, đang ngồi đối diện với mình. */
export const isAtPeace = ({ def, attackIndex }: Mob) => def.ai === 'mirror' && attackIndex === MIRROR_CALM;

/** Tâm ma mượn hình của chính người chơi nên dùng các đoạn của nhân vật. */
export function nextHeartDemonFrame(
  animation: MobAnimation,
  mob: Mob,
  classId: ClassId,
  clock: number,
  dt: number,
): number {
  if (mob.state !== animation.state) {
    animation.state = mob.state;
    animation.stateTime = 0;
  }
  animation.stateTime += dt;
  const speed = Math.abs(mob.body.vx);
  animation.walkCycle += (dt * speed) / PHYSICS.run;
  const isUltimate = mob.attackIndex === HEART_DEMON_ULTIMATE;
  if (mob.state === 'rest' && isAtPeace(mob)) return heroFrameAt(classId, 'sit', animation.stateTime);
  if (mob.state === 'act') return heroFrameAt(classId, 'dash', animation.stateTime);
  if (mob.state === 'wind' && isUltimate) return heroFrameAt(classId, 'cast5', animation.stateTime);
  if (mob.state === 'wind') return heroFrameAt(classId, 'atk2', Math.min(0.12, animation.stateTime * 0.4));
  if (mob.state === 'rest' && !isUltimate && animation.stateTime < 0.38) {
    return heroFrameAt(classId, 'atk2', 0.13 + animation.stateTime);
  }
  return speed > 8 ? heroFrameAt(classId, 'run', animation.walkCycle) : heroFrameAt(classId, 'idle', clock);
}
