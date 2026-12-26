import { isFlying, PHYSICS } from '@ctl/shared';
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
  walkCycle: number;
  idleCycle: number;
  lastHurtTimer: number;
}
export const createMobAnimation = (state: Mob['state']): MobAnimation => ({
  state,
  stateTime: 0,
  action: null,
  actionTime: 0,
  walkCycle: Math.random(),
  idleCycle: Math.random(),
  lastHurtTimer: 0,
});

/** Những đoạn phải diễn cho trọn dù quái đã đổi trạng thái. */
const UNINTERRUPTIBLE: (MobClip | null)[] = ['hurt', 'howl', 'act', 'tail'];

/** Quái lao hoặc nhảy tới: dừng lại là đứng khựng ngay, bụi tung lên dưới chân. */
const LUNGING_AIS: MobAi[] = ['charge', 'guard', 'leap'];
export const hasJustLanded = (animation: MobAnimation, mob: Mob) =>
  animation.state === 'act' && mob.state !== 'act' && LUNGING_AIS.includes(mob.def.ai);

export function playMobClip(animation: MobAnimation, clip: MobClip) {
  animation.action = clip;
  animation.actionTime = 0;
}

/** Đoạn báo trước đòn đánh. Trùm có nhiều đòn nên mỗi đòn một điệu bộ. */
function windUpClip({ def, attackIndex }: Mob): MobClip {
  switch (def.ai) {
    case 'boss':
      return attackIndex === 2 ? 'howl' : 'wind';
    case 'blood':
      return attackIndex === 3 ? 'howl' : 'wind';
    case 'dragon':
      return attackIndex % 2 ? 'howl' : attackIndex === 2 ? 'tail' : 'wind';
    default:
      return 'wind';
  }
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
    if (mob.def.ai === 'blink') {
      animation.action = null;
    } else {
      play(clips.rush ? 'rush' : 'act');
    }
  } else if (mob.state === 'rest' && previous === 'wind') {
    if (action !== 'howl' && action !== 'tail') {
      play('act');
    }
  } else if (!UNINTERRUPTIBLE.includes(action)) {
    animation.action = null;
  }
  if (landed) {
    animation.action = null;
  }
}

/** Khung của đoạn diễn một lần, null khi đã diễn xong. */
function actionFrame(animation: MobAnimation, mob: Mob, clips: MobSheet['clips'], dt: number): number | null {
  const clip = clips[animation.action!];
  const isHolding = (animation.action === 'wind' || animation.action === 'howl') && mob.state === 'wind';
  animation.actionTime += dt;
  const isPlaying = clip.loop ? mob.state === 'act' : isHolding || animation.actionTime < clip.duration;
  if (!isPlaying) return null;
  const frame = Math.floor((animation.actionTime / clip.duration) * clip.frameCount);
  return clip.firstFrame + (clip.loop ? frame % clip.frameCount : Math.min(clip.frameCount - 1, frame));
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
  if (animation.action) {
    const frame = actionFrame(animation, mob, clips, dt);
    if (frame !== null) return frame;
    animation.action = null;
  }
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
  if (mob.state === 'wind') return heroFrameAt(classId, 'atk2', Math.min(0.12, animation.stateTime * 0.4));
  if (mob.state === 'rest' && animation.stateTime < 0.38) {
    return heroFrameAt(classId, 'atk2', 0.13 + animation.stateTime);
  }
  return speed > 8 ? heroFrameAt(classId, 'run', animation.walkCycle) : heroFrameAt(classId, 'idle', clock);
}
