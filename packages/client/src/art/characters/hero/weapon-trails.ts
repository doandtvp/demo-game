/** Vệt sáng quét theo đúng đường đi của lưỡi vũ khí. */
import type { ClassId } from '@ctl/shared';
import { bakeAtlas } from '../../drawing/atlas';
import type { Atlas } from '../../drawing/atlas';
import { rgb } from '../../drawing/colors';
import { clamp01, lerp } from '../../drawing/math';
import type { Raster } from '../../drawing/raster';
import { solveJoints } from '../skeleton';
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
] as const;

export function bakeTrails(classId: ClassId): { atlas: Atlas; firstFrames: Partial<Record<ClipName, number>> } {
  const firstFrames: Partial<Record<ClipName, number>> = {};
  const jobs: ((r: Raster) => void)[] = [];
  const { weapon, trail } = CLASS_LOOKS[classId];
  const { trailLength: bladeLength } = WEAPON_ART[weapon];
  // phái không có vệt vũ khí thì để một khung trống cho đủ bộ hình
  if (!trail || !bladeLength) {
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
        const span = 0.2;
        const SAMPLES = 26;
        const strength = new Float32Array(raster.w * raster.h);
        const reach = new Float32Array(raster.w * raster.h);
        for (let s = 0; s < SAMPLES; s++) {
          const u0 = Math.max(0, now - span * (1 - s / SAMPLES));
          const u1 = Math.max(0, now - span * (1 - (s + 1) / SAMPLES));
          const p0 = clip.pose(u0);
          const p1 = clip.pose(u1);
          const from = solveJoints(p0, TRAIL_FRAME.anchorX, TRAIL_FRAME.anchorY, bladeLength);
          const to = solveJoints(p1, TRAIL_FRAME.anchorX, TRAIL_FRAME.anchorY, bladeLength);
          const speed = Math.hypot(from.tip.x - to.tip.x, from.tip.y - to.tip.y) / ((u1 - u0) * clip.duration || 1);
          if (speed < 260) continue;
          const f = (s + 1) / SAMPLES;
          const power = Math.min(1, (speed - 260) / 500) * f;
          const steps = Math.ceil(Math.hypot(from.tip.x - to.tip.x, from.tip.y - to.tip.y) * 1.6) + 1;
          for (let q = 0; q <= steps; q++) {
            const e = q / steps;
            const gx = lerp(from.hand.x, to.hand.x, e);
            const gy = lerp(from.hand.y, to.hand.y, e);
            const an = lerp(p0.weaponAngle + p0.spin, p1.weaponAngle + p1.spin, e);
            const cx = Math.cos(an);
            const cy = Math.sin(an);
            for (let d = bladeLength * (1 - 0.62 * f); d <= bladeLength; d += 0.5) {
              const x = Math.round(gx + cx * d);
              const y = Math.round(gy + cy * d);
              if (x < 0 || y < 0 || x >= raster.w || y >= raster.h) continue;
              const j = y * raster.w + x;
              const v = power * clamp01(0.25 + (d / bladeLength - 0.38) * 1.3);
              if (v > strength[j]) {
                strength[j] = v;
                reach[j] = d / bladeLength;
              }
            }
          }
        }
        for (let j = 0; j < strength.length; j++) {
          if (strength[j] > 0.04) {
            const v = strength[j];
            const c2 = reach[j] > 0.93 || v > 0.86 ? 0xffffffff : v > 0.5 ? lightColor : darkColor;
            raster.pixels[j] = ((((Math.round(Math.min(1, v * 1.25) * 5) / 5) * 255) << 24) | (c2 & 0xffffff)) >>> 0;
          }
        }
      });
    }
  }
  return {
    atlas: bakeAtlas(TRAIL_FRAME.w, TRAIL_FRAME.h, jobs.length, (raster, i) => jobs[i](raster), false),
    firstFrames: firstFrames,
  };
}
