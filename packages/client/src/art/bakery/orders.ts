/** Những món xưởng vẽ nhận làm. Đơn hàng chỉ gồm chữ và số để gửi được sang luồng phụ. */
import { MAPS } from '@ctl/shared';
import type { ClassId, MapId, Rank } from '@ctl/shared';
import { bakeHeroClip } from '../characters/hero/hero-atlas';
import type { ClipName } from '../characters/hero/hero-clips';
import type { HeroLook } from '../characters/hero/hero-look';
import { bakeTrails } from '../characters/hero/weapon-trails';
import { bakeNpc } from '../characters/npcs/npc-atlas';
import type { NpcArtKey } from '../characters/npcs/npc-atlas';
import type { Atlas, AtlasFrame } from '../drawing/atlas';
import { effectAnimation } from '../effects/effect-library';
import type { EffectId } from '../effects/effect-library';
import { bakeCritter } from '../landscape/critters';
import type { CritterKind } from '../landscape/critters';
import { bakeTufts } from '../landscape/grasses';
import type { Landscape } from '../landscape/landscape';
import { MAP_LANDSCAPES } from '../landscape/map-landscapes';
import { createChunkJob } from '../landscape/terrain';
import { bakeMobSheet } from '../mobs/mob-sheets';
import type { MobSheetPlan } from '../mobs/mob-sheets';
import type { ArtMobId } from '../mobs/mob-table';

export type BakeOrder =
  | { kind: 'hero'; look: HeroLook; clip: ClipName }
  | { kind: 'trail'; classId: ClassId }
  | { kind: 'npc'; id: NpcArtKey }
  | { kind: 'mob'; id: ArtMobId; rank: Rank }
  | { kind: 'chunk'; map: MapId; x: number; y: number }
  /** Một hình của cảnh: trời, dải phông nền hay đồ vật, gọi theo khóa. */
  | { kind: 'scenery'; map: MapId; key: string }
  | { kind: 'tufts'; map: MapId }
  | { kind: 'effect'; id: EffectId }
  | { kind: 'critter'; id: CritterKind };

/** Cách cắt tấm hình thành khung. */
export type SheetLayout = Pick<Atlas, 'w' | 'h' | 'density' | 'frameCount'> & { frames: AtlasFrame[] };
/** Món làm xong. `canvas` là null khi chỗ ấy không có gì để vẽ. */
export interface Baked {
  canvas: HTMLCanvasElement | null;
  layout?: SheetLayout;
  mob?: MobSheetPlan;
}
/** Việc làm dần được: máy không có luồng phụ thì mỗi khung hình làm một ít. */
export interface BakeTask {
  step(ms: number): boolean;
  result(): Baked;
}

const fromAtlas = ({ canvas, ...layout }: Atlas): Baked => ({ canvas, layout });
/** Việc nhỏ, làm một hơi là xong. */
const atOnce = (bake: () => Baked): BakeTask => {
  let baked: Baked | null = null;
  return {
    step: () => {
      baked ??= bake();
      return true;
    },
    result: () => baked!,
  };
};
const landscapeOf = (map: MapId): Landscape => MAP_LANDSCAPES[map]!;

/** Khóa của trời, dùng chung cách gọi với các hình khác của cảnh. */
export const SKY_KEY = 'sky';
function drawScenery(map: MapId, key: string) {
  const { sky, skyMarks, strips, objects } = landscapeOf(map);
  if (key === SKY_KEY) return sky();
  const source = [...skyMarks, ...strips, ...objects].find(candidate => candidate.key === key);
  if (!source) throw new Error(`Cảnh ${map} không có hình "${key}"`);
  return source.draw();
}

export function createTask(order: BakeOrder): BakeTask {
  switch (order.kind) {
    case 'hero': {
      const job = bakeHeroClip(order.look, order.clip);
      return { step: ms => job.step(ms), result: () => fromAtlas(job.atlas!) };
    }
    case 'trail': {
      const job = bakeTrails(order.classId);
      return { step: ms => job.step(ms), result: () => fromAtlas(job.atlas!) };
    }
    case 'npc': {
      const job = bakeNpc(order.id);
      return { step: ms => job.step(ms), result: () => fromAtlas(job.atlas!) };
    }
    case 'mob': {
      const { job, plan } = bakeMobSheet(order.id, order.rank);
      return { step: ms => job.step(ms), result: () => ({ ...fromAtlas(job.atlas!), mob: plan }) };
    }
    case 'chunk': {
      const job = createChunkJob(MAPS[order.map], landscapeOf(order.map).terrain, order.x, order.y);
      return { step: ms => job.step(ms), result: () => ({ canvas: job.canvas }) };
    }
    case 'scenery':
      return atOnce(() => ({ canvas: drawScenery(order.map, order.key) }));
    case 'effect': {
      const animation = effectAnimation(order.id);
      return { step: ms => animation.step(ms), result: () => fromAtlas(animation.atlas) };
    }
    case 'critter': {
      const job = bakeCritter(order.id);
      return { step: ms => job.step(ms), result: () => fromAtlas(job.atlas!) };
    }
    case 'tufts':
      return atOnce(() => fromAtlas(bakeTufts(landscapeOf(order.map).terrain.grass!)));
  }
}
