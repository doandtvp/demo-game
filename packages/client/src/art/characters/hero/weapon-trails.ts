/** Vệt sáng quét theo đúng đường đi của lưỡi vũ khí. */
import type { ClassId } from '@ctl/shared';
import { bakeAtlas } from '../../drawing/atlas';
import type { Atlas } from '../../drawing/atlas';
import { rgb } from '../../drawing/colors';
import { clamp01, lerp } from '../../drawing/math';
import type { Point } from '../../drawing/math';
import type { Raster } from '../../drawing/raster';
import type { PoseClip } from '../pose';
import { backWeaponAngle, solveJoints } from '../skeleton';
import type { WeaponArt } from '../weapons/weapon-kit';
import { WEAPON_ART } from '../weapons/weapons';
import { HERO_CLIPS } from './hero-clips';
import type { ClipName } from './hero-clips';
import { CLASS_LOOKS } from './hero-look';

export const TRAIL_FRAME = { w: 112, h: 96, anchorX: 52, anchorY: 76 };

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

/** Vết để lại trên từng điểm ảnh: đậm bao nhiêu, và ở khoảng nào trên lưỡi. */
interface Smear {
  strength: Float32Array;
  reach: Float32Array;
}
const TRAIL_SECONDS_PART = 0.2;
const SAMPLES = 26;
/** Lưỡi đi chậm hơn mức này (điểm ảnh mỗi giây) thì không để lại vệt. */
const MIN_SPEED = 260;

/** Quét lưỡi từ chỗ cũ tới chỗ mới; `freshness` từ 0 tới 1, càng mới càng đậm và dài. */
function smearBlade(raster: Raster, smear: Smear, from: BladeAt, to: BladeAt, power: number, freshness: number) {
  const steps = Math.ceil(Math.hypot(from.tip.x - to.tip.x, from.tip.y - to.tip.y) * 1.6) + 1;
  for (let step = 0; step <= steps; step++) {
    const part = step / steps;
    const handX = lerp(from.hand.x, to.hand.x, part);
    const handY = lerp(from.hand.y, to.hand.y, part);
    const angle = lerp(from.angle, to.angle, part);
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const length = lerp(from.length, to.length, part);
    for (let d = length * (1 - 0.62 * freshness); d <= length; d += 0.5) {
      const x = Math.round(handX + cos * d);
      const y = Math.round(handY + sin * d);
      if (x < 0 || y < 0 || x >= raster.w || y >= raster.h) continue;
      const index = y * raster.w + x;
      const strength = power * clamp01(0.25 + (d / length - 0.38) * 1.3);
      if (strength > smear.strength[index]) {
        smear.strength[index] = strength;
        smear.reach[index] = d / length;
      }
    }
  }
}

function paintSmear(raster: Raster, { strength, reach }: Smear, darkColor: number, lightColor: number) {
  for (let i = 0; i < strength.length; i++) {
    const value = strength[i];
    if (value <= 0.04) continue;
    const color = reach[i] > 0.93 || value > 0.86 ? 0xffffffff : value > 0.5 ? lightColor : darkColor;
    raster.pixels[i] = ((((Math.round(Math.min(1, value * 1.25) * 5) / 5) * 255) << 24) | (color & 0xffffff)) >>> 0;
  }
}

export function bakeTrails(classId: ClassId): { atlas: Atlas; firstFrames: Partial<Record<ClipName, number>> } {
  const firstFrames: Partial<Record<ClipName, number>> = {};
  const jobs: ((r: Raster) => void)[] = [];
  const { weapon, trail } = CLASS_LOOKS[classId];
  const weaponArt = WEAPON_ART[weapon];
  // phái không có vệt vũ khí thì để một khung trống cho đủ bộ hình
  if (!trail || !weaponArt.trailLength) {
    return { atlas: bakeAtlas(TRAIL_FRAME.w, TRAIL_FRAME.h, 1, () => {}, false), firstFrames };
  }
  for (const name of TRAILED_CLIPS) {
    const clip = HERO_CLIPS[classId][name];
    const isStrong = name.endsWith('2') || name.startsWith('cast');
    const [darkColor, lightColor] = trail[isStrong ? 'strong' : 'light'].map(color => rgb(color));
    firstFrames[name] = jobs.length;
    for (let i = 0; i < clip.frameCount; i++) {
      jobs.push(raster => {
        const now = (i + 0.5) / clip.frameCount;
        const timeAt = (sample: number) => Math.max(0, now - TRAIL_SECONDS_PART * (1 - sample / SAMPLES));
        const size = raster.w * raster.h;
        const smear = { strength: new Float32Array(size), reach: new Float32Array(size) };
        for (let sample = 0; sample < SAMPLES; sample++) {
          const seconds = (timeAt(sample + 1) - timeAt(sample)) * clip.duration || 1;
          const before = bladesAt(clip, timeAt(sample), weaponArt);
          for (const [blade, to] of bladesAt(clip, timeAt(sample + 1), weaponArt).entries()) {
            const from = before[blade];
            const speed = Math.hypot(from.tip.x - to.tip.x, from.tip.y - to.tip.y) / seconds;
            if (speed < MIN_SPEED || !from.isHeld) continue;
            const freshness = (sample + 1) / SAMPLES;
            const power = Math.min(1, (speed - MIN_SPEED) / 500) * freshness;
            smearBlade(raster, smear, from, to, power, freshness);
          }
        }
        paintSmear(raster, smear, darkColor, lightColor);
      });
    }
  }
  return {
    atlas: bakeAtlas(TRAIL_FRAME.w, TRAIL_FRAME.h, jobs.length, (raster, i) => jobs[i](raster), false),
    firstFrames,
  };
}
