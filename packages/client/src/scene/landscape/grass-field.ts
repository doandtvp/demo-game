/** Cỏ và hoa dại trên mặt đất: rạp theo gió, rạp hẳn khi có người chạy qua. */
import { EMPTY, SOLID, TILE, tileAt } from '@ctl/shared';
import type { MapDef } from '@ctl/shared';
import { hash2d } from '../../art/drawing/math';
import { TUFT_KINDS, TUFT_LEANS } from '../../art/landscape/grasses';
import { PRIORITY } from '../bakery';
import type { TextureOrders } from '../texture-orders';
import type { SceneImage } from '../scene-kit';
import type { WorldScene } from '../world-scene';

/** Trung bình mỗi ô đất có ngần này khóm. */
const TUFTS_PER_TILE = 0.62;
/** Phần khóm mọc phía trước chân người. */
const FRONT_SHARE = 0.3;
const DEPTHS = { behind: 7, front: 34 };
const MIDDLE_LEAN = (TUFT_LEANS - 1) / 2;
const TROD_REACH = 10;
const TROD_HEIGHT = 6;
/** Bị chiêu đè thì rạp sâu hơn giẫm chân, nên cũng lâu đứng dậy hơn. */
const PRESSED = 1.5;

interface Tuft {
  image: SceneImage;
  kind: number;
  x: number;
  y: number;
  /** Bị rạp sang bên nào, từ -1 tới 1, tự đứng dậy dần. */
  bend: number;
}

export class GrassField {
  private tufts: Tuft[] = [];
  constructor(
    private scene: WorldScene,
    private orders: TextureOrders,
  ) {}

  build(map: MapDef) {
    const key = this.scene.sceneryTextures.markUsed(`tufts_${map.id}`);
    this.orders.request(key, { kind: 'tufts', map: map.id }, PRIORITY.scenery, () => this.sow(map, key));
  }
  /** Gieo cỏ. Chỗ mọc tính từ tọa độ nên lần nào vào cũng giống nhau. */
  private sow(map: MapDef, key: string) {
    for (let column = 0; column < map.tiles.w; column++) {
      for (let row = 2; row < map.tiles.h; row++) {
        if (tileAt(map.tiles, column, row) !== SOLID || tileAt(map.tiles, column, row - 1) !== EMPTY) continue;
        this.plant(key, column, row);
      }
    }
  }
  private plant(key: string, column: number, row: number) {
    const chance = hash2d(column * 5 + 1, row * 3 + 7);
    if (chance > TUFTS_PER_TILE) return;
    const kind = Math.floor(hash2d(column, row + 50) * TUFT_KINDS);
    const x = column * TILE + hash2d(column + 9, row) * TILE;
    const y = row * TILE;
    const image = this.scene.add
      .image(x, y + 1.5, key, 0)
      .setOrigin(0.5, 1)
      .setDepth(chance < FRONT_SHARE * TUFTS_PER_TILE ? DEPTHS.front : DEPTHS.behind)
      .setScale(0.8 + hash2d(column + 3, row + 3) * 0.4);
    this.tufts.push({ image, kind, x, y, bend: 0 });
  }
  destroy() {
    for (const { image } of this.tufts) {
      image.destroy();
    }
    this.tufts = [];
  }

  /** Chiêu thổi qua: cỏ trong tầm rạp về hướng `direction`, 0 là rạp ra xa tâm. */
  press(x: number, y: number, reach: number, direction: number) {
    for (const tuft of this.tufts) {
      const dx = tuft.x - x;
      if (Math.abs(dx) < reach && Math.abs(tuft.y - y) < TROD_HEIGHT) {
        tuft.bend = (direction || Math.sign(dx)) * PRESSED;
      }
    }
  }

  update(dt: number, gust: number) {
    const { viewLeft, viewWidth, clock, playerX, playerY, gameState } = this.scene;
    const isRunning = Math.abs(gameState.motion.vx) > 20;
    for (const tuft of this.tufts) {
      const isVisible = tuft.x > viewLeft - 20 && tuft.x < viewLeft + viewWidth + 20;
      if (tuft.image.visible !== isVisible) {
        tuft.image.setVisible(isVisible);
      }
      if (!isVisible) continue;
      const dx = tuft.x - playerX;
      if (isRunning && Math.abs(dx) < TROD_REACH && Math.abs(tuft.y - playerY) < TROD_HEIGHT) {
        tuft.bend = dx < 0 ? -1 : 1;
      }
      tuft.bend -= Math.sign(tuft.bend) * Math.min(Math.abs(tuft.bend), dt * 1.4);
      // từng đợt gió quét ngang bản đồ
      const wind = Math.sin(clock * 1.9 - tuft.x * 0.03) * 0.32 * gust + 0.1;
      const lean = Math.max(-1, Math.min(1, wind + tuft.bend));
      const frame = tuft.kind * TUFT_LEANS + Math.round(MIDDLE_LEAN + lean * MIDDLE_LEAN);
      tuft.image.setFrame(frame, false, false);
    }
  }
}
