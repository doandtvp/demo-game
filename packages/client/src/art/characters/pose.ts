/** Tư thế bộ xương người và cách nội suy giữa các tư thế khóa. */
import { clamp01, lerp, smooth } from '../drawing/math';

/** Tư thế của bộ xương người. Góc: 0 là phía trước mặt, dương là xuống dưới. Chân tính theo vị trí bàn chân, đầu gối tự gập. */
export interface Pose {
  x: number;
  y: number;
  lean: number;
  headX: number;
  headY: number;
  frontFootX: number;
  frontFootY: number;
  backFootX: number;
  backFootY: number;
  upperArm: number;
  forearm: number;
  backUpperArm: number;
  backForearm: number;
  weaponAngle: number;
  /** Vũ khí tay sau lệch bao nhiêu so với cẳng tay sau; chỉ vũ khí đôi mới dùng. */
  backGrip: number;
  /** Lộn cả người, tính bằng radian. */
  spin: number;
  /** Nét mặt: 0 thường, 1 nhắm mắt, 2 nghiêm, 3 đau, 4 cười. */
  blink: number;
  /** 1 là ngồi xếp bằng. */
  sit: number;
  /** Từ 0,5 trở lên thì cầm vũ khí. */
  weaponShown: number;
  glow: number;
  /** Dây cung kéo tới đâu: 0 là dây thẳng, 1 là sát tay sau. Đàn: 0 là ôm bằng tay trước, 1 là đặt trên tay sau. Nguyệt nha: 1 là phóng hết xích. */
  pull: number;
  /** Trò nhỏ trên tay sau: lửa nhảy, nốt nhạc, khói mực; phái nào vẽ gì thì khai trong outfits/. */
  flourish: number;
}

export const BASE_POSE: Pose = {
  x: 0,
  y: 0,
  lean: 0.03,
  headX: 0,
  headY: 0,
  frontFootX: 3.4,
  frontFootY: 0,
  backFootX: -3.6,
  backFootY: 0,
  upperArm: 1.75,
  forearm: 1.05,
  backUpperArm: 1.9,
  backForearm: 1.45,
  weaponAngle: 0.5,
  backGrip: 0,
  spin: 0,
  blink: 0,
  sit: 0,
  weaponShown: 1,
  glow: 0,
  pull: 0,
  flourish: 0,
};
const POSE_FIELDS = Object.keys(BASE_POSE) as (keyof Pose)[];
/** Những trường chỉ có vài mức, không pha giữa hai tư thế được. */
const STEPPED_FIELDS: (keyof Pose)[] = ['blink', 'sit'];

const EASINGS = {
  in: (t: number) => t * t,
  out: (t: number) => 1 - (1 - t) ** 3,
  io: smooth,
  snap: (t: number) => 1 - (1 - t) ** 5,
};
/** Thời điểm 0–1, những trường đổi so với tư thế gốc, và nhịp đi tới tư thế này. */
type Keyframe = [time: number, changes: Partial<Pose>, easing?: keyof typeof EASINGS];

/** Nội suy giữa các tư thế khóa; trường nào không ghi thì giữ theo tư thế gốc. */
export function poseTrack(base: Pose, keyframes: Keyframe[]): (progress: number) => Pose {
  const keys = keyframes.map(([time, changes, easing = 'io']) => ({
    time,
    pose: { ...base, ...changes },
    ease: EASINGS[easing],
  }));
  return progress => {
    let index = 0;
    while (index < keys.length - 2 && progress > keys[index + 1].time) {
      index++;
    }
    const from = keys[index];
    const to = keys[Math.min(index + 1, keys.length - 1)];
    const blend = to.ease(clamp01((progress - from.time) / (to.time - from.time || 1)));
    const pose = {} as Pose;
    for (const field of POSE_FIELDS) {
      pose[field] = STEPPED_FIELDS.includes(field)
        ? (blend < 0.5 ? from : to).pose[field]
        : lerp(from.pose[field], to.pose[field], blend);
    }
    return pose;
  };
}

export interface PoseClip {
  frameCount: number;
  duration: number;
  loop?: boolean;
  pose: (progress: number) => Pose;
  wind?: (progress: number) => readonly [x: number, y: number];
}

/** Phần chu kỳ bàn chân chạm đất, còn lại là đưa chân lên trước. */
const CONTACT_PART = 0.42;
const FOOT_FRONT = 9;
const FOOT_BACK = -8.5;
function runningFoot(cycle: number): { x: number; y: number } {
  const phase = cycle - Math.floor(cycle);
  if (phase < CONTACT_PART) return { x: lerp(FOOT_FRONT, FOOT_BACK, phase / CONTACT_PART), y: 0 };
  const swing = (phase - CONTACT_PART) / 0.58;
  return {
    x: lerp(FOOT_BACK, FOOT_FRONT, smooth(swing)),
    y: -Math.sin(Math.PI * Math.min(1, swing * 1.12)) * 7 * (1 - swing * 0.35),
  };
}
/** Thêm chân chạy vào một tư thế. stride: sải chân, 1 là chạy hết tốc lực; lift, bounce: nhấc chân và nhún người. */
export function runLegs(pose: Pose, progress: number, stride = 1, { lift = 1, bounce = 1 } = {}): Pose {
  const front = runningFoot(progress);
  const back = runningFoot(progress + 0.5);
  return {
    ...pose,
    frontFootX: front.x * stride,
    frontFootY: front.y * stride * lift,
    backFootX: back.x * stride,
    backFootY: back.y * stride * lift,
    y: pose.y + (-1.3 * Math.sin((progress * 2 - 0.13) * Math.PI * 2) - 0.4) * stride * bounce,
  };
}
