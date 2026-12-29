/** Kho hình của các bộ trang phục: vẽ dần từng chút mỗi khung hình. */
import type * as Phaser from 'phaser';
import type { ClassId } from '@ctl/shared';
import { bakeHero } from '../art/characters/hero/hero-atlas';
import type { HeroLook } from '../art/characters/hero/hero-look';
import { bakeTrails } from '../art/characters/hero/weapon-trails';
import type { BakeJob } from '../art/drawing/atlas';
import { dropTexture, ensureAtlasTexture } from './scene-kit';

type TrailFrames = ReturnType<typeof bakeTrails>['firstFrames'];

/** Bộ nào không ai mặc suốt ngần này giây thì bỏ hình: mỗi bộ tốn gần 10 MB, khu đông người đổi đồ liên tục. */
const UNWORN_SECONDS = 120;

export class Wardrobe {
  private baking = new Map<string, BakeJob>();
  /** Mỗi bộ đã bao nhiêu giây không ai mặc. */
  private unwornTimes = new Map<string, number>();
  private trailFrames = new Map<ClassId, TrailFrames>();
  constructor(private scene: Phaser.Scene) {}

  /** Trả về khóa ảnh nếu đã sẵn sàng, chưa thì xếp hàng rồi trả null. drawNow: phải có ngay. */
  textureFor(look: HeroLook, drawNow = false): string | null {
    const key = `hero_${look.classId}_${look.robe}_${look.weapon}${look.shadow ? '_s' : ''}`;
    if (this.scene.textures.exists(key)) {
      this.markWorn(key);
      return key;
    }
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
    this.markWorn(key);
  }
  /** Ai đang mặc bộ nào thì báo mỗi khung hình, kể cả bộ cũ còn mặc tạm trong lúc chờ vẽ bộ mới. */
  markWorn(key: string) {
    this.unwornTimes.set(key, 0);
  }
  /** Bỏ hình của những bộ đã lâu không ai mặc. */
  discardUnworn(dt: number) {
    for (const [key, seconds] of this.unwornTimes) {
      this.unwornTimes.set(key, seconds + dt);
      if (seconds > UNWORN_SECONDS) {
        dropTexture(this.scene, key);
        this.unwornTimes.delete(key);
      }
    }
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
