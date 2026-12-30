/** Vệt sáng quét theo đúng đường đi của lưỡi vũ khí. */
import type { ClassId } from '@ctl/shared';
import { createPixelJob } from '../../drawing/atlas';
import type { BakeJob, PixelFrame } from '../../drawing/atlas';
import { mixColor, rgb } from '../../drawing/colors';
import { ditherAt } from '../../drawing/dither';
import { lerp, noise } from '../../drawing/math';
import type { Point } from '../../drawing/math';
import { ART_DENSITY } from '../../drawing/painter';
import type { PoseClip } from '../pose';
import { backWeaponAngle, solveJoints } from '../skeleton';
import type { WeaponArt } from '../weapons/weapon-kit';
import { WEAPON_ART } from '../weapons/weapons';
import { HERO_CLIPS } from './hero-clips';
import type { ClipName } from './hero-clips';
import { CLASS_LOOKS } from './hero-look';

export const TRAIL_FRAME = { w: 150, h: 124, anchorX: 70, anchorY: 96 };

const TRAILED_CLIPS = [
  'atk0',
  'atk1',
  'atk2',
  'atkA0',
  'atkA1',
  'atkA2',
  'atkR0',
  'atkR1',
  'atkR2',
  'cast0',
  'cast3',
  'cast5',
  'cast8',
] as const;

/** Một lưỡi vũ khí ở một thời điểm: tay cầm, hướng và mũi. */
interface BladeAt {
  hand: Point;
  angle: number;
  tip: Point;
  /** Từ tay tới mũi. */
  length: number;
  /** Vừa phóng đi thì tay không, không để lại vệt. */
  isHeld: boolean;
}
/** Đưa ra mọi lưỡi đang cầm ở thời điểm `time`; vũ khí đôi thì có hai. */
function bladesAt(clip: PoseClip, time: number, { trailLength = 0, chainReach = 0, isPaired }: WeaponArt): BladeAt[] {
  const pose = clip.pose(time);
  const length = trailLength + pose.pull * chainReach;
  const { hand, backHand, tip, backTip } = solveJoints(pose, TRAIL_FRAME.anchorX, TRAIL_FRAME.anchorY, length);
  const front = { hand, angle: pose.weaponAngle + pose.spin, tip, length, isHeld: pose.weaponShown >= 0.5 };
  return isPaired
    ? [front, { hand: backHand, angle: backWeaponAngle(pose), tip: backTip, length, isHeld: true }]
    : [front];
}

/** Lưỡi đi chậm hơn mức này (đơn vị game mỗi giây) thì không để lại vệt. */
const MIN_SPEED = 260;
/** Vệt kéo dài bấy nhiêu phần của động tác về phía trước đó. */
const TRAIL_PART = 0.24;
const SAMPLES = 84;
/** Vệt vươn quá mũi vũ khí một chút: phóng đại thì mắt mới kịp thấy. */
const REACH = 1.1;
/** Chỗ mới nhất vệt rộng bằng ngần này phần chiều dài vũ khí, càng về đuôi càng thon. */
const WIDTH = 0.72;

/** Các lớp màu của vệt, từ mép ngoài vào trong. */
interface TrailColors {
  edge: number;
  light: number;
  middle: number;
  deep: number;
}
const layersOf = ([dark, light]: [string, string]): TrailColors => ({
  edge: rgb('#ffffff'),
  light: rgb(light),
  middle: mixColor(rgb(light), rgb(dark), 0.55),
  deep: rgb(dark),
});

/** Quét lưỡi từ chỗ cũ tới chỗ mới. age từ 0 (vừa quét) tới 1 (sắp tan): càng cũ càng mảnh, càng rách. */
function sweepBlade({ pixels, w, h }: PixelFrame, from: BladeAt, to: BladeAt, age: number, colors: TrailColors) {
  const travelled = Math.hypot(from.tip.x - to.tip.x, from.tip.y - to.tip.y);
  const steps = Math.ceil(travelled * REACH * ART_DENSITY * 1.5) + 1;
  for (let step = 0; step <= steps; step++) {
    const part = step / steps;
    const handX = lerp(from.hand.x, to.hand.x, part);
    const handY = lerp(from.hand.y, to.hand.y, part);
    const angle = lerp(from.angle, to.angle, part);
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const reach = lerp(from.length, to.length, part) * (REACH - age * 0.05);
    const width = WIDTH * (1 - age) ** 1.25 * reach;
    for (let d = reach - width; d <= reach; d += 0.35 / ART_DENSITY) {
      // khe gió rách dần
      if (noise(d * 1.1, angle * 1.3 + 7) < age * 0.62 - 0.06) continue;
      const px = Math.round((handX + cos * d) * ART_DENSITY);
      const py = Math.round((handY + sin * d) * ART_DENSITY);
      if (px < 0 || py < 0 || px >= w || py >= h) continue;
      const across = (reach - d) / Math.max(0.2, width);
      if (across > 0.62 && (across - 0.62) / 0.38 > ditherAt(px, py)) continue;
      pixels[py * w + px] =
        across < 0.2 && age < 0.72
          ? colors.edge
          : across < 0.46
            ? colors.light
            : across < 0.74
              ? colors.middle
              : colors.deep;
    }
  }
}

function drawTrail(frame: PixelFrame, clip: PoseClip, now: number, weaponArt: WeaponArt, colors: TrailColors) {
  const sampleSeconds = (TRAIL_PART / SAMPLES) * clip.duration;
  let before: BladeAt[] | null = null;
  for (let sample = 0; sample <= SAMPLES; sample++) {
    const age = 1 - sample / SAMPLES;
    const blades = bladesAt(clip, Math.max(0, now - TRAIL_PART * age), weaponArt);
    blades.forEach((blade, index) => {
      const last = before?.[index];
      if (!last?.isHeld) return;
      const speed = Math.hypot(last.tip.x - blade.tip.x, last.tip.y - blade.tip.y) / sampleSeconds;
      if (speed > MIN_SPEED) {
        sweepBlade(frame, last, blade, age, colors);
      }
    });
    before = blades;
  }
}

const trailOf = (classId: ClassId) => {
  const { weapon, trail } = CLASS_LOOKS[classId];
  const weaponArt = WEAPON_ART[weapon];
  return trail && weaponArt.trailLength ? { trail, weaponArt } : null;
};

type TrailFrames = Partial<Record<ClipName, number>>;
const knownFrames = new Map<ClassId, TrailFrames>();
/** Khung đầu của vệt ứng với từng động tác. Phái không có vệt vũ khí thì để trống. */
export function trailFramesOf(classId: ClassId): TrailFrames {
  let frames = knownFrames.get(classId);
  if (!frames) {
    frames = {};
    let next = 0;
    for (const name of trailOf(classId) ? TRAILED_CLIPS : []) {
      frames[name] = next;
      next += HERO_CLIPS[classId][name].frameCount;
    }
    knownFrames.set(classId, frames);
  }
  return frames;
}

/** Vệt của mọi động tác một phái; phái không có vệt thì một khung trống cho đủ bộ hình. */
export function bakeTrails(classId: ClassId): BakeJob {
  const { w, h } = TRAIL_FRAME;
  const source = trailOf(classId);
  if (!source) return createPixelJob(w, h, 1, () => {});
  const { trail, weaponArt } = source;
  const frames: ((frame: PixelFrame) => void)[] = [];
  for (const name of TRAILED_CLIPS) {
    const clip = HERO_CLIPS[classId][name];
    const isStrong = name.endsWith('2') || name.startsWith('cast');
    const colors = layersOf(trail[isStrong ? 'strong' : 'light']);
    for (let i = 0; i < clip.frameCount; i++) {
      frames.push(frame => drawTrail(frame, clip, (i + 0.5) / clip.frameCount, weaponArt, colors));
    }
  }
  return createPixelJob(w, h, frames.length, (frame, index) => frames[index](frame));
}
