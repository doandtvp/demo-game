/** Hình đặt ở xưởng vẽ: xong thì nạp vào kho rồi báo cho những ai đang chờ. */
import type * as Phaser from 'phaser';
import type { Baked, BakeOrder } from '../art/bakery/orders';
import { ART_DENSITY } from '../art/drawing/painter';
import { PRIORITY } from './bakery';
import type { Bakery, BakeHandle } from './bakery';
import { ensureAtlasTexture, ensureTexture } from './scene-kit';

interface Waiting {
  handle: BakeHandle;
  priority: number;
  callbacks: (() => void)[];
}

/** Nạp một món vừa vẽ xong vào kho hình. */
export function storeBaked(scene: Phaser.Scene, key: string, { canvas, layout }: Baked) {
  if (!canvas) return;
  if (layout) {
    ensureAtlasTexture(scene, key, { canvas, ...layout });
  } else {
    ensureTexture(scene, key, () => canvas, ART_DENSITY);
  }
}

export class TextureOrders {
  private waiting = new Map<string, Waiting>();
  constructor(
    private scene: Phaser.Scene,
    private bakery: Bakery,
  ) {}

  /** Gọi `onReady` khi kho đã có hình `key`; có sẵn thì gọi ngay. */
  request(key: string, order: BakeOrder, priority: number, onReady: () => void) {
    if (this.scene.textures.exists(key)) {
      onReady();
      return;
    }
    const known = this.waiting.get(key);
    if (known) {
      known.callbacks.push(onReady);
      known.priority = Math.min(known.priority, priority);
      known.handle.hurry(priority);
      return;
    }
    const callbacks = [onReady];
    const handle = this.bakery.order(order, priority, baked => {
      this.waiting.delete(key);
      storeBaked(this.scene, key, baked);
      for (const callback of callbacks) {
        callback();
      }
    });
    // vẽ ngay ở luồng chính thì có thể đã xong trước khi ghi sổ
    if (!this.scene.textures.exists(key)) {
      this.waiting.set(key, { handle, priority, callbacks });
    }
  }
  /** Thôi chờ. Hình nào isKept bảo giữ thì xưởng vẫn vẽ nốt cho vào kho, chỉ là không báo ai nữa. */
  cancelAll(isKept: (key: string) => boolean = () => false) {
    for (const [key, { handle, callbacks }] of this.waiting) {
      callbacks.length = 0;
      if (!isKept(key)) {
        handle.cancel();
        this.waiting.delete(key);
      }
    }
  }
  /** Còn thiếu hình nào phải thấy ngay lúc vừa vào vùng không. */
  get isMissingScenery() {
    return [...this.waiting.values()].some(({ priority }) => priority <= PRIORITY.scenery);
  }
}
