/** Kho hình của các bộ trang phục: vẽ dần từng chút mỗi khung hình. */
import type * as Phaser from 'phaser';
import type { ClassId } from '@ctl/shared';
import { bakeHero } from '../art/characters/hero/hero-atlas';
import type { HeroLook } from '../art/characters/hero/hero-look';
import { bakeTrails } from '../art/characters/hero/weapon-trails';
import type { BakeJob } from '../art/drawing/atlas';
import { ensureAtlasTexture } from './scene-kit';

type TrailFrames = ReturnType<typeof bakeTrails>['firstFrames'];
export class Wardrobe {
  private baking = new Map<string, BakeJob>();
  private trailFrames = new Map<ClassId, TrailFrames>();
  constructor(private scene: Phaser.Scene) {}

  /** Trả về khóa ảnh nếu đã sẵn sàng, chưa thì xếp hàng rồi trả null. drawNow: phải có ngay. */
  textureFor(look: HeroLook, drawNow = false): string | null {
    const key = `hero_${look.classId}_${look.robe}_${look.weapon}${look.shadow ? '_s' : ''}`;
    if (this.scene.textures.exists(key)) return key;
    const job = this.baking.get(key) ?? bakeHero(look);
    this.baking.set(key, job);
    if (!drawNow) return null;
    job.step(Infinity);
    this.finish(key, job);
    return key;
  }
  /** Vẽ tiếp bộ đang dở trong khoảng thời gian cho phép. */
  bakeSome(ms: number) {
    const [next] = this.baking;
    if (!next) return;
    const [key, job] = next;
    if (job.step(ms)) {
      this.finish(key, job);
    }
  }
  private finish(key: string, job: BakeJob) {
    ensureAtlasTexture(this.scene, key, job.atlas!);
    this.baking.delete(key);
  }
  /** Khung đầu của vệt kiếm ứng với từng đoạn hoạt ảnh. */
  trailFramesOf(classId: ClassId): TrailFrames {
    const known = this.trailFrames.get(classId);
    if (known) return known;
    const { atlas, firstFrames } = bakeTrails(classId);
    ensureAtlasTexture(this.scene, 'trail_' + classId, atlas);
    this.trailFrames.set(classId, firstFrames);
    return firstFrames;
  }
}
