/**
 * Kho hình của các bộ trang phục. Mỗi động tác là một tấm riêng, đặt vẽ ở xưởng:
 * đứng và chạy vẽ trước, động tác nào cần ngay thì chen lên đầu hàng.
 */
import type * as Phaser from 'phaser';
import type { ClassId } from '@ctl/shared';
import { heroStillAtlas } from '../art/characters/hero/hero-atlas';
import { HERO_CLIPS } from '../art/characters/hero/hero-clips';
import type { ClipName } from '../art/characters/hero/hero-clips';
import type { HeroLook } from '../art/characters/hero/hero-look';
import { bakeTrails } from '../art/characters/hero/weapon-trails';
import { PRIORITY } from './bakery';
import type { Bakery, BakeHandle } from './bakery';
import { dropTexture, ensureAtlasTexture } from './scene-kit';
import { storeBaked } from './texture-orders';

type TrailFrames = ReturnType<typeof bakeTrails>['firstFrames'];

/** Bộ nào không ai mặc suốt ngần này giây thì bỏ hình: khu đông người đổi đồ liên tục. */
const UNWORN_SECONDS = 120;
/** Ai cũng cần hai động tác này. */
const CORE_CLIPS: ClipName[] = ['idle', 'run'];
interface Outfit {
  look: HeroLook;
  /** Đã bao nhiêu giây không ai mặc. */
  unwornSeconds: number;
  /** Tên mọi tấm hình đã nạp vào kho. */
  textures: Set<string>;
  /** Những động tác đang đặt vẽ. */
  orders: Map<ClipName, BakeHandle>;
}

const outfitKey = ({ classId, robe, weapon, shadow }: HeroLook) =>
  `hero_${classId}_${robe}_${weapon}${shadow ? '_s' : ''}`;
const clipKey = (outfit: string, clip: ClipName | 'still') => `${outfit}:${clip}`;

export class Wardrobe {
  private outfits = new Map<string, Outfit>();
  private trailFrames = new Map<ClassId, TrailFrames>();
  constructor(
    private scene: Phaser.Scene,
    private bakery: Bakery,
  ) {}

  // ---------- Mặc đồ ----------
  /** Lấy một bộ ra dùng, trả về tên bộ. isComplete: vẽ sẵn hết mọi động tác, nếu không thì động tác nào cần mới vẽ. */
  wear(look: HeroLook, isComplete = false): string {
    const key = outfitKey(look);
    if (!this.outfits.has(key)) {
      this.outfits.set(key, { look, unwornSeconds: 0, textures: new Set(), orders: new Map() });
      const allClips = Object.keys(HERO_CLIPS[look.classId]) as ClipName[];
      for (const clip of new Set([...CORE_CLIPS, ...(isComplete ? allClips : [])])) {
        this.order(key, clip, CORE_CLIPS.includes(clip) ? PRIORITY.nearby : PRIORITY.later);
      }
    }
    this.markWorn(key);
    return key;
  }
  /** Bộ này đã có hình đứng yên cử động được chưa. */
  isReady(outfit: string) {
    return this.outfits.get(outfit)?.textures.has(clipKey(outfit, 'idle')) ?? false;
  }
  /**
   * Hình của một động tác. Chưa vẽ xong thì cho mượn dáng đứng, đồng thời đẩy động tác ấy lên đầu hàng.
   * Lúc chưa có gì cả thì vẽ ngay đúng một khung đứng yên.
   */
  textureFor(outfit: string, clip: ClipName): { key: string; isBorrowed: boolean } {
    const { textures, look } = this.outfits.get(outfit)!;
    const wanted = clipKey(outfit, clip);
    if (textures.has(wanted)) return { key: wanted, isBorrowed: false };
    this.order(outfit, clip, PRIORITY.urgent);
    const standing = clipKey(outfit, 'idle');
    if (textures.has(standing)) return { key: standing, isBorrowed: true };
    const still = clipKey(outfit, 'still');
    if (!textures.has(still)) {
      ensureAtlasTexture(this.scene, still, heroStillAtlas(look));
      textures.add(still);
    }
    return { key: still, isBorrowed: true };
  }
  /** Ai đang mặc bộ nào thì báo mỗi khung hình, kể cả bộ cũ còn mặc tạm trong lúc chờ vẽ bộ mới. */
  markWorn(outfit: string) {
    const known = this.outfits.get(outfit);
    if (known) {
      known.unwornSeconds = 0;
    }
  }

  /** Đặt vẽ một động tác; đã đặt rồi thì chỉ giục nhanh lên. */
  private order(key: string, clip: ClipName, priority: number) {
    const outfit = this.outfits.get(key)!;
    const known = outfit.orders.get(clip);
    if (known) {
      known.hurry(priority);
      return;
    }
    const texture = clipKey(key, clip);
    const handle = this.bakery.order({ kind: 'hero', look: outfit.look, clip }, priority, baked => {
      storeBaked(this.scene, texture, baked);
      outfit.textures.add(texture);
      outfit.orders.delete(clip);
    });
    if (!outfit.textures.has(texture)) {
      outfit.orders.set(clip, handle);
    }
  }
  /** Bỏ hình của những bộ đã lâu không ai mặc. */
  discardUnworn(dt: number) {
    for (const [key, outfit] of this.outfits) {
      outfit.unwornSeconds += dt;
      if (outfit.unwornSeconds <= UNWORN_SECONDS) continue;
      for (const texture of outfit.textures) {
        dropTexture(this.scene, texture);
      }
      for (const order of outfit.orders.values()) {
        order.cancel();
      }
      this.outfits.delete(key);
    }
  }

  // ---------- Vệt vũ khí ----------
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
