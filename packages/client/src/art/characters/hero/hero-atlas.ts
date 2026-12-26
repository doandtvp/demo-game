/** Nướng khung hình nhân vật. */
import { bakeAtlas, createBakeJob } from '../../drawing/atlas';
import type { Atlas, BakeJob } from '../../drawing/atlas';
import type { Raster } from '../../drawing/raster';
import { clipPainter } from '../body';
import { HERO_CLIPS } from './hero-clips';
import type { ClipName } from './hero-clips';
import { bodyLookOf } from './hero-look';
import type { HeroLook } from './hero-look';

export const HERO_FRAME = { w: 88, h: 70, anchorX: 44, anchorY: 62 };

/** Tất cả khung hình của một bộ trang phục, nướng dần để đổi đồ hay gặp người lạ không bị khựng. */
export function bakeHero(heroLook: HeroLook): BakeJob {
  const look = bodyLookOf(heroLook);
  const jobs: ((r: Raster) => void)[] = [];
  for (const clip of Object.values(HERO_CLIPS[heroLook.classId])) {
    let paint: ReturnType<typeof clipPainter> | null = null;
    for (let i = 0; i < clip.frameCount; i++) {
      jobs.push(raster => (paint ??= clipPainter(clip, look, HERO_FRAME.anchorX, HERO_FRAME.anchorY))(raster, i));
    }
  }
  return createBakeJob(HERO_FRAME.w, HERO_FRAME.h, jobs.length, (raster, i) => jobs[i](raster));
}

/** Một khung đơn lẻ, dùng cho chân dung và màn chọn nhân vật. */
export function heroStill(look: HeroLook, clip: ClipName, t: number, armed = true): HTMLCanvasElement {
  const clipDef = HERO_CLIPS[look.classId][clip];
  const paint = clipPainter(clipDef, bodyLookOf(look, armed), HERO_FRAME.anchorX, HERO_FRAME.anchorY);
  const frame = Math.min(clipDef.frameCount - 1, Math.floor(t * clipDef.frameCount));
  return bakeAtlas(HERO_FRAME.w, HERO_FRAME.h, 1, raster => paint(raster, frame)).canvas;
}

/** Dải khung của một đoạn, dùng để chạy hoạt ảnh trên giao diện. */
export function heroClipAtlas(look: HeroLook, clip: ClipName): Atlas {
  const clipDef = HERO_CLIPS[look.classId][clip];
  const paint = clipPainter(clipDef, bodyLookOf(look), HERO_FRAME.anchorX, HERO_FRAME.anchorY);
  return bakeAtlas(HERO_FRAME.w, HERO_FRAME.h, clipDef.frameCount, paint);
}
