/** Kho hình riêng của từng vùng: trời, núi, đất, cây, quái. Đi khỏi đủ xa thì bỏ, kẻo dạo hết thế giới là đầy bộ nhớ điện thoại. */
import { dropTexture } from './scene-kit';
import type { WorldScene } from './world-scene';

/** Giữ hình của ngần này vùng gần nhất, để qua lại một cánh cổng thì không phải vẽ lại. */
const KEPT_PLACES = 2;

export class SceneryTextures {
  /** Vùng nào đã dùng những hình nào, vùng vừa tới đứng cuối. */
  private keysByPlace = new Map<string, Set<string>>();
  private currentKeys = new Set<string>();
  constructor(private scene: WorldScene) {}

  /** Gọi trước khi dựng vùng mới. */
  enter(place: string) {
    this.currentKeys = this.keysByPlace.get(place) ?? new Set();
    this.keysByPlace.delete(place);
    this.keysByPlace.set(place, this.currentKeys);
  }
  /** Vùng đang đứng cần hình này. */
  markUsed(key: string) {
    this.currentKeys.add(key);
    return key;
  }
  /** Vùng sắp tới sẽ cần hình này, vẽ sẵn thì giữ lại đó. */
  reserve(place: string, key: string) {
    const keys = this.keysByPlace.get(place) ?? new Set();
    this.keysByPlace.set(place, keys.add(key));
    return key;
  }
  /** Bỏ hình của những vùng đã xa. Gọi sau khi dựng xong vùng mới, lúc không còn vật nào mang hình cũ. */
  discardFar() {
    const farPlaces = [...this.keysByPlace.keys()].slice(0, -KEPT_PLACES);
    const farKeys = new Set(farPlaces.flatMap(place => [...this.keysByPlace.get(place)!]));
    for (const place of farPlaces) {
      this.keysByPlace.delete(place);
    }
    for (const key of farKeys) {
      if ([...this.keysByPlace.values()].some(keys => keys.has(key))) continue;
      this.scene.mobGallery.forget(key);
      dropTexture(this.scene, key);
    }
  }
}
