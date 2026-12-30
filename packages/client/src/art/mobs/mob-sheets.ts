/** Nướng tấm khung hình của từng loài ở từng bậc. */
import { RANK_SIZE } from '@ctl/shared';
import type { Rank } from '@ctl/shared';
import { clipPainter } from '../characters/body';
import { bakeNow, createPaintJob } from '../drawing/atlas';
import type { BakeJob } from '../drawing/atlas';
import { rgb } from '../drawing/colors';
import { sinTurn, smooth } from '../drawing/math';
import { PaintedRaster } from '../drawing/painted-raster';
import { ART_DENSITY } from '../drawing/painter';
import type { Painter } from '../drawing/painter';
import type { Raster } from '../drawing/raster';
import { dissolve } from './dissolve';
import type { MobArt, MobClip, MobPose } from './mob-art';
import { MOB_ART } from './mob-table';
import type { ArtMobId } from './mob-table';

/** Cách dùng tấm hình của một loài: cỡ khung, chỗ chạm đất, động tác nào ở khung nào. */
export interface MobSheetPlan {
  w: number;
  h: number;
  anchorX: number;
  anchorY: number;
  clips: Record<MobClip, { firstFrame: number; frameCount: number; duration: number; loop: boolean }>;
}

const CLIP_FRAME_COUNTS: Record<MobClip, number> = {
  idle: 14,
  walk: 14,
  wind: 8,
  act: 10,
  hurt: 5,
  die: 14,
  rush: 8,
  howl: 10,
  tail: 10,
};

const RESTING_POSE: Omit<MobPose, 'isLeader'> = {
  stride: 0,
  strideStrength: 0,
  breath: 0,
  wind: 0,
  act: 0,
  hurt: 0,
  time: 0,
  howl: 0,
  rush: 0,
  tail: 0,
};

/** Một đoạn hoạt ảnh. pose nhận t từ 0 tới 1, chỉ cần ghi những gì khác lúc đứng yên. */
interface ClipPlan {
  name: MobClip;
  duration: number;
  loop: boolean;
  pose: (t: number) => Partial<MobPose>;
}

/** Các đoạn một loài cần có, theo đúng thứ tự khung trong tấm ảnh. */
function planClips(art: MobArt): ClipPlan[] {
  const { walkDuration, rushDuration, flies, gallops, wobbles, hasHowl, hasTail } = art;
  const once = (name: MobClip, duration: number, pose: ClipPlan['pose']) => ({ name, duration, pose, loop: false });
  const looped = (name: MobClip, duration: number, pose: ClipPlan['pose']) => ({ name, duration, pose, loop: true });
  const plans = [
    looped('idle', flies ? walkDuration * 1.25 : 1.7, t => ({ breath: sinTurn(t), time: t, stride: flies ? t : 0 })),
    looped('walk', walkDuration, t => ({ stride: t, strideStrength: 1, time: t, breath: sinTurn(t) * 0.4 })),
    once('wind', 0.34, t => ({ wind: smooth(t * 1.15), time: t })),
    once('act', 0.5, t => ({ act: Math.max(0.03, t * 0.96), time: t })),
    wobbles
      ? once('hurt', 0.4, t => ({ hurt: Math.max(0.05, t), time: t }))
      : once('hurt', 0.2, t => ({ hurt: 1 - t * 0.7, time: t })),
  ];
  if (rushDuration) {
    const legs = gallops ? { strideStrength: 1.5, act: 0.35 } : {};
    plans.push(looped('rush', rushDuration, t => ({ ...legs, stride: t, rush: 1, time: t })));
  }
  if (hasHowl) {
    plans.push(once('howl', 0.45, t => ({ howl: smooth(t * 1.4), time: t })));
  }
  if (hasTail) {
    plans.push(once('tail', 0.62, t => ({ tail: Math.max(0.01, smooth(t)), time: t })));
  }
  plans.push(once('die', 0.62, t => ({ hurt: smooth(t * 3), time: t })));
  return plans;
}

type FramePainter = (painter: Painter, frame: number, t: number) => void;

/** Cách vẽ từng khung của một đoạn: loài dáng người đi qua bộ xương, loài khác tự vẽ. */
function framePainter(id: ArtMobId, plan: ClipPlan, isLeader: boolean): FramePainter {
  const art = MOB_ART[id];
  const { centerX, groundY } = anchorOf(art);
  const poseAt = (t: number): MobPose => ({ ...RESTING_POSE, isLeader, ...plan.pose(t) });
  const { paint, draw } = art;
  if (paint) {
    return (painter, _, t) => paint(painter, poseAt(t), centerX, groundY);
  }
  if (draw) {
    return (painter, _, t) => draw(new PaintedRaster(painter), poseAt(t), centerX, groundY);
  }
  const { look, clips } = art.rig!(isLeader, groundY);
  const isDying = plan.name === 'die';
  const source = clips[plan.name] ?? (isDying ? clips.hurt : undefined);
  if (!source) throw new Error(`${id} thiếu động tác ${plan.name}`);
  // chết là diễn ngược cú giật khi trúng đòn rồi đứng im tan dần
  const pose = isDying ? (t: number) => source.pose(Math.max(0, 0.25 - t)) : source.pose;
  const loop = isDying ? source.loop : plan.loop;
  const clip = { ...source, frameCount: CLIP_FRAME_COUNTS[plan.name], duration: plan.duration, loop, pose };
  let paintPose: ReturnType<typeof clipPainter> | null = null;
  return (painter, frame) =>
    (paintPose ??= clipPainter(clip, look, centerX, groundY))(new PaintedRaster(painter), frame);
}

/** Điểm chạm đất của con quái trong khung, tính ở cỡ gốc. */
const anchorOf = ({ w, h, below = 0 }: MobArt) => ({ centerX: w / 2, groundY: h - 3 - below });

/** Từ hàng `top` xuống đáy khung thì nhạt dần, như thân chìm sâu xuống nước. */
function fadeBelow({ pixels, w, h }: Raster, top: number) {
  for (let y = top; y < h; y++) {
    const share = 1 - (y - top + 1) / (h - top);
    for (let index = y * w; index < (y + 1) * w; index++) {
      const color = pixels[index];
      pixels[index] = (((color >>> 24) * share) << 24) | (color & 0xffffff);
    }
  }
}

/** Tấm hình đang vẽ và cách dùng nó. */
interface SheetJob {
  job: BakeJob;
  plan: MobSheetPlan;
}

/**
 * Tấm khung hình của một loài ở một bậc: thường, tinh anh, thủ lĩnh. Vẽ thẳng ở cỡ thật nên không vỡ hạt.
 * isStill: chỉ vẽ khung đứng yên, mọi động tác đều trỏ về khung ấy.
 */
export function bakeMobSheet(id: ArtMobId, rank: Rank, isStill = false): SheetJob {
  const art = MOB_ART[id];
  const scale = RANK_SIZE[rank] * (art.scale ?? 1);
  const w = Math.ceil(art.w * scale);
  const h = Math.ceil(art.h * scale);
  const { centerX, groundY } = anchorOf(art);
  const clips = {} as MobSheetPlan['clips'];
  const frames: { paint: (painter: Painter) => void; finish: (pixels: Raster) => void }[] = [];
  for (const plan of planClips(art)) {
    const { name, duration, loop } = plan;
    const frameCount = isStill ? 1 : CLIP_FRAME_COUNTS[name];
    clips[name] = { firstFrame: isStill ? 0 : frames.length, frameCount, duration, loop };
    if (isStill && frames.length) continue;
    const paint = framePainter(id, plan, rank === 2);
    for (let frame = 0; frame < frameCount; frame++) {
      const t = loop ? frame / frameCount : frame / (frameCount - 1);
      frames.push({
        paint: painter => {
          paint(painter, frame, t);
          painter.endPart();
        },
        finish: pixels => {
          if (name === 'die') {
            dissolve(pixels, t, rgb(art.dissolveColor ?? '#c8b0ff'));
          }
          if (art.sinksAt !== undefined) {
            fadeBelow(pixels, Math.round((groundY + art.sinksAt) * scale * ART_DENSITY));
          }
        },
      });
    }
  }
  return {
    job: createPaintJob(
      w,
      h,
      frames.length,
      (painter, index) => frames[index].paint(painter),
      (pixels, index) => frames[index].finish(pixels),
      scale,
    ),
    plan: { w, h, anchorX: centerX * scale, anchorY: groundY * scale + 0.5, clips },
  };
}

const bakeAll = ({ job, plan }: SheetJob) => ({ ...plan, atlas: bakeNow(job) });
/** Tấm hình đủ động tác, có ngay. */
export const mobSheetNow = (id: ArtMobId, rank: Rank = 0) => bakeAll(bakeMobSheet(id, rank));
/** Hình đứng yên một khung, đủ nhanh để vẽ ngay lúc quái hiện ra. */
export const bakeMobStill = (id: ArtMobId, rank: Rank = 0) => bakeAll(bakeMobSheet(id, rank, true));
