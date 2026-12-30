/** Nướng khung hình nhân vật. */
import { atlasFrameCanvas, bakeNow, createPaintJob } from '../../drawing/atlas';
import type { Atlas, BakeJob } from '../../drawing/atlas';
import type { PoseClip } from '../pose';
import { HERO_CLIPS } from './hero-clips';
import type { ClipName } from './hero-clips';
import { bodyLookOf } from './hero-look';
import type { HeroLook } from './hero-look';
import { personClipPainter } from '../person/person-painter';
import { outfitStyle } from './outfits/outfits';

export const HERO_FRAME = { w: 108, h: 94, anchorX: 52, anchorY: 78 };

/** Lấy dáng ở chừng này của nhịp thở. */
const STILL_MOMENT = 0.1;

const paintClip = (clip: PoseClip, look: HeroLook, armed = true) =>
  personClipPainter(
    clip,
    bodyLookOf(look, armed),
    HERO_FRAME.anchorX,
    HERO_FRAME.anchorY,
    outfitStyle(look.classId, look.robe),
  );

/** Một động tác của một bộ trang phục, nướng dần để đổi đồ hay gặp người lạ không bị khựng. */
export function bakeHeroClip(look: HeroLook, clip: ClipName): BakeJob {
  const clipDef = HERO_CLIPS[look.classId][clip];
  let paint: ReturnType<typeof paintClip> | null = null;
  return createPaintJob(HERO_FRAME.w, HERO_FRAME.h, clipDef.frameCount, (painter, frame) =>
    (paint ??= paintClip(clipDef, look))(painter, frame),
  );
}
/** Dải khung của một đoạn, có ngay. */
export function heroClipAtlas(look: HeroLook, clip: ClipName): Atlas {
  return bakeNow(bakeHeroClip(look, clip));
}

/** Dáng đứng một khung, đủ nhanh để vẽ ngay lúc cần. */
export function heroStillAtlas(look: HeroLook, armed = true): Atlas {
  const clip = HERO_CLIPS[look.classId].idle;
  const paint = paintClip(clip, look, armed);
  const frame = Math.floor(STILL_MOMENT * clip.frameCount);
  return bakeNow(createPaintJob(HERO_FRAME.w, HERO_FRAME.h, 1, painter => paint(painter, frame)));
}
/** Dáng đứng thành ảnh rời, dùng cho chân dung và màn chọn nhân vật. */
export const heroStill = (look: HeroLook, armed = true) => atlasFrameCanvas(heroStillAtlas(look, armed));
