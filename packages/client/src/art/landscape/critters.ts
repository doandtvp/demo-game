/** Con vật quanh nhà, chỉ để ngắm. Thêm con mới: vẽ ở file riêng rồi ghi một dòng vào bảng CRITTERS. */
import { createPaintJob } from '../drawing/atlas';
import type { BakeJob } from '../drawing/atlas';
import type { Painter } from '../drawing/painter';
import { drawCat } from './critter-cat';
import type { CritterClip } from './critter-clips';
import { drawChick, drawFowl, fowlMotion, HEN, ROOSTER } from './critter-fowl';

export type CritterKind = 'rooster' | 'hen' | 'chick' | 'cat';

export interface CritterSheet {
  w: number;
  h: number;
  clips: Record<CritterClip, { firstFrame: number; frameCount: number; seconds: number }>;
}
interface CritterArt {
  w: number;
  h: number;
  clips: Record<CritterClip, { frameCount: number; seconds: number }>;
  paint: (painter: Painter, clip: CritterClip, t: number) => void;
}

const FOWL_CLIPS: CritterArt['clips'] = {
  rest: { frameCount: 1, seconds: 1 },
  walk: { frameCount: 10, seconds: 0.62 },
  act: { frameCount: 14, seconds: 1.2 },
  flee: { frameCount: 8, seconds: 0.26 },
};
const CRITTERS: Record<CritterKind, CritterArt> = {
  rooster: {
    w: 40,
    h: 30,
    clips: FOWL_CLIPS,
    paint: (painter, clip, t) => drawFowl(painter, ROOSTER, 29.2, 22, fowlMotion(clip, t)),
  },
  hen: {
    w: 32,
    h: 25,
    clips: FOWL_CLIPS,
    paint: (painter, clip, t) => drawFowl(painter, HEN, 24.2, 16, fowlMotion(clip, t)),
  },
  chick: { w: 14, h: 12, clips: FOWL_CLIPS, paint: drawChick },
  cat: {
    w: 34,
    h: 24,
    clips: {
      rest: { frameCount: 12, seconds: 2.6 },
      walk: { frameCount: 12, seconds: 0.8 },
      act: { frameCount: 14, seconds: 1.8 },
      flee: { frameCount: 8, seconds: 0.34 },
    },
    paint: drawCat,
  },
};
const CLIP_ORDER: CritterClip[] = ['rest', 'walk', 'act', 'flee'];

export function critterSheet(kind: CritterKind): CritterSheet {
  const { w, h, clips } = CRITTERS[kind];
  let next = 0;
  const placed = CLIP_ORDER.map(name => {
    const firstFrame = next;
    next += clips[name].frameCount;
    return [name, { ...clips[name], firstFrame }];
  });
  return { w, h, clips: Object.fromEntries(placed) as CritterSheet['clips'] };
}
export function bakeCritter(kind: CritterKind): BakeJob {
  const { w, h, clips, paint } = CRITTERS[kind];
  const frames = CLIP_ORDER.flatMap(name =>
    Array.from({ length: clips[name].frameCount }, (_, i) => ({ name, t: i / clips[name].frameCount })),
  );
  return createPaintJob(w, h, frames.length, (painter, i) => paint(painter, frames[i].name, frames[i].t));
}
