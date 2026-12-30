/** Kho hình của quái: đặt vẽ theo loài và bậc, trong lúc chờ thì có sẵn một khung đứng yên. */
import type { Rank } from '@ctl/shared';
import { bakeMobStill } from '../art/mobs/mob-sheets';
import type { MobSheetPlan } from '../art/mobs/mob-sheets';
import type { ArtMobId } from '../art/mobs/mob-table';
import { PRIORITY } from './bakery';
import type { Bakery, BakeHandle } from './bakery';
import { ensureAtlasTexture } from './scene-kit';
import { storeBaked } from './texture-orders';
import type { WorldScene } from './world-scene';

/** Hình của một loài ở một bậc: tên trong kho và cách đặt lên cảnh. */
export interface MobSheet extends MobSheetPlan {
  key: string;
}
const sheetKey = (id: ArtMobId, rank: Rank) => `mob_${id}_${rank}`;

export class MobGallery {
  private sheets = new Map<string, MobSheet>();
  private waiting = new Map<string, BakeHandle>();
  constructor(
    private scene: WorldScene,
    private bakery: Bakery,
  ) {}

  /** Hình đủ động tác; chưa có thì đặt vẽ và trả về null. */
  sheetFor(id: ArtMobId, rank: Rank, isNeededNow = false): MobSheet | null {
    const key = sheetKey(id, rank);
    this.scene.sceneryTextures.markUsed(key);
    const sheet = this.sheets.get(key);
    if (sheet) return sheet;
    const priority = isNeededNow ? PRIORITY.urgent : PRIORITY.later;
    const known = this.waiting.get(key);
    if (known) {
      known.hurry(priority);
      return null;
    }
    const handle = this.bakery.order({ kind: 'mob', id, rank }, priority, baked => {
      this.waiting.delete(key);
      storeBaked(this.scene, key, baked);
      this.sheets.set(key, { ...baked.mob!, key });
    });
    if (!this.sheets.has(key)) {
      this.waiting.set(key, handle);
    }
    return this.sheets.get(key) ?? null;
  }
  /** Khung đứng yên, có ngay. */
  stillFor(id: ArtMobId, rank: Rank): MobSheet {
    const key = `${sheetKey(id, rank)}_still`;
    this.scene.sceneryTextures.markUsed(key);
    let sheet = this.sheets.get(key);
    if (!sheet) {
      const { atlas, ...plan } = bakeMobStill(id, rank);
      ensureAtlasTexture(this.scene, key, atlas);
      sheet = { ...plan, key };
      this.sheets.set(key, sheet);
    }
    return sheet;
  }
  /** Hình đã bị bỏ khỏi kho thì quên luôn, lần sau cần sẽ vẽ lại. */
  forget(key: string) {
    this.sheets.delete(key);
    this.waiting.get(key)?.cancel();
    this.waiting.delete(key);
  }
}
