/** Nướng tấm khung hình của từng loài ở từng bậc. */
import { RANK_SIZE } from '@ctl/shared';
import type { Rank } from '@ctl/shared';
import { clipPainter } from '../characters/body';
import { createBakeJob } from '../drawing/atlas';
import type { Atlas, BakeJob } from '../drawing/atlas';
import { rgb } from '../drawing/colors';
import { sinTurn, smooth } from '../drawing/math';
import { ScaledRaster } from '../drawing/raster';
import type { Raster } from '../drawing/raster';
import { dissolve } from './dissolve';
import type { MobArt, MobClip, MobPose } from './mob-art';
import { MOB_ART } from './mob-table';
import type { ArtMobId } from './mob-table';

export interface MobSheet {
  atlas: Atlas;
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

type FramePainter = (raster: Raster, frame: number, t: number) => void;

/** Cách vẽ từng khung của một đoạn: loài dáng người đi qua bộ xương, loài khác tự vẽ. */
function framePainter(id: ArtMobId, plan: ClipPlan, isLeader: boolean): FramePainter {
  const art = MOB_ART[id];
  const { centerX, groundY } = anchorOf(art);
  const { draw } = art;
  if (draw) {
    return (raster, _, t) => draw(raster, { ...RESTING_POSE, isLeader, ...plan.pose(t) }, centerX, groundY);
  }
  const { look, clips } = art.rig!(isLeader, groundY);
  const isDying = plan.name === 'die';
  const source = clips[plan.name] ?? (isDying ? clips.hurt : undefined);
  if (!source) throw new Error(`${id} thiếu động tác ${plan.name}`);
  // chết là diễn ngược cú giật khi trúng đòn rồi đứng im tan dần
  const pose = isDying ? (t: number) => source.pose(Math.max(0, 0.25 - t)) : source.pose;
  const loop = isDying ? source.loop : plan.loop;
  const clip = { ...source, frameCount: CLIP_FRAME_COUNTS[plan.name], duration: plan.duration, loop, pose };
  let paint: ReturnType<typeof clipPainter> | null = null;
  return (raster, frame) => (paint ??= clipPainter(clip, look, centerX, groundY))(raster, frame);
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

interface SheetJob {
  job: BakeJob;
  finish: (atlas: Atlas) => MobSheet;
}

/** Tấm khung hình của một loài ở một bậc: thường, tinh anh, thủ lĩnh. Vẽ thẳng ở cỡ thật nên không vỡ hạt. */
function createSheetJob(id: ArtMobId, rank: Rank): SheetJob {
  const art = MOB_ART[id];
  const scale = RANK_SIZE[rank] * (art.scale ?? 1);
  const w = Math.ceil(art.w * scale);
  const h = Math.ceil(art.h * scale);
  const { centerX, groundY } = anchorOf(art);
  const clips = {} as MobSheet['clips'];
  const frames: ((raster: Raster) => void)[] = [];
  for (const plan of planClips(art)) {
    const { name, duration, loop } = plan;
    const frameCount = CLIP_FRAME_COUNTS[name];
    clips[name] = { firstFrame: frames.length, frameCount, duration, loop };
    const paint = framePainter(id, plan, rank === 2);
    for (let frame = 0; frame < frameCount; frame++) {
      const t = loop ? frame / frameCount : frame / (frameCount - 1);
      frames.push(raster => {
        paint(scale === 1 ? raster : new ScaledRaster(raster, scale), frame, t);
        raster.outline();
        if (name === 'die') {
          dissolve(raster, t, rgb(art.dissolveColor ?? '#c8b0ff'));
        }
        if (art.sinksAt !== undefined) {
          fadeBelow(raster, Math.round((groundY + art.sinksAt) * scale));
        }
      });
    }
  }
  return {
    job: createBakeJob(w, h, frames.length, (raster, index) => frames[index](raster), false),
    finish: atlas => ({ atlas, w, h, anchorX: centerX * scale, anchorY: groundY * scale + 0.5, clips }),
  };
}

const finishedSheets = new Map<string, MobSheet>();
const pendingSheets = new Map<string, SheetJob>();

/** Khóa chung của tấm hình, ở đây và trong kho của Phaser. */
export const mobSheetKey = (id: ArtMobId, rank: Rank) => `mob_${id}_${rank}`;
/** Bỏ tấm hình đã vẽ hoặc đang xếp hàng. Cần lại thì vẽ lại từ đầu. */
export function forgetMobSheet(key: string) {
  finishedSheets.delete(key);
  pendingSheets.delete(key);
}

function finishSheet(key: string, { job, finish }: SheetJob) {
  const sheet = finish(job.atlas!);
  pendingSheets.delete(key);
  finishedSheets.set(key, sheet);
  return sheet;
}

/** Có sẵn thì trả về, chưa có thì xếp hàng nướng dần và trả về null. isUrgent: phải có ngay, chịu khựng một nhịp. */
export function mobSheet(id: ArtMobId, rank: Rank = 0, isUrgent = true): MobSheet | null {
  const key = mobSheetKey(id, rank);
  const ready = finishedSheets.get(key);
  if (ready) return ready;
  const pending = pendingSheets.get(key) ?? createSheetJob(id, rank);
  pendingSheets.set(key, pending);
  if (!isUrgent) return null;
  pending.job.step(Infinity);
  return finishSheet(key, pending);
}

/** Mỗi khung hình nướng thêm một ít, để tinh anh hay thủ lĩnh hiện ra không làm khựng máy. */
export function bakeSomeMobSheets(milliseconds: number) {
  const [next] = pendingSheets;
  if (!next) return;
  const [key, pending] = next;
  if (pending.job.step(milliseconds)) {
    finishSheet(key, pending);
  }
}
