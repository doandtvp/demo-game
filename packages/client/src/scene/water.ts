/** Biển của bản đồ: khối nước sau lưng địa hình, lớp nước trong và sóng phủ trước chân người chơi. */
import { SOLID, TILE, tileAt } from '@ctl/shared';
import type { MapDef } from '@ctl/shared';
import type * as Phaser from 'phaser';
import { drawSeaBody, drawWaves, SEA_DEPTH, WAVE_HEIGHT } from '../art/environment/water';
import { ensureTexture } from './scene-kit';
import type { WorldScene } from './world-scene';

const DEPTHS = { body: -6, farWave: -5, veil: 36, nearWave: 37 };
/** Lớp nước phủ phía trước đủ trong để còn thấy chân và quái. */
const VEIL_ALPHA = 0.42;
/** Dưới đáy bản đồ còn phần đất nối thêm trên điện thoại, nước phải phủ quá chỗ đó. */
const BELOW_MAP = 200;
const SPLASH_SPEED = 40;

interface Wave {
  image: Phaser.GameObjects.TileSprite;
  speed: number;
  phase: number;
}

export class Water {
  private bodies: Phaser.GameObjects.TileSprite[] = [];
  private waves: Wave[] = [];
  /** Mặt nước theo điểm ảnh, null là bản đồ không có biển. */
  private surfaceY: number | null = null;
  constructor(private scene: WorldScene) {}

  build({ tiles, seaLevel }: MapDef) {
    for (const image of [...this.bodies, ...this.waves.map(wave => wave.image)]) {
      image.destroy();
    }
    this.bodies = [];
    this.waves = [];
    this.surfaceY = seaLevel === undefined ? null : Math.round(seaLevel * TILE);
    if (this.surfaceY === null) return;
    const y = this.surfaceY;
    const width = tiles.w * TILE;
    const depth = Math.min(SEA_DEPTH, tiles.h * TILE - y + BELOW_MAP);
    this.addBody(-width / 2, y, width * 2, depth, DEPTHS.body);
    this.addWave(-width / 2, y - 3, width * 2, { depth: DEPTHS.farWave, speed: -9, phase: 1 });
    for (const [from, to] of openWater(tiles, y)) {
      this.addBody(from, y + WAVE_HEIGHT - 4, to - from, depth, DEPTHS.veil).setAlpha(VEIL_ALPHA);
      this.addWave(from, y, to - from, { depth: DEPTHS.nearWave, speed: 14, phase: 0 }).setAlpha(0.72);
    }
  }
  private addBody(x: number, y: number, width: number, height: number, depth: number) {
    const key = ensureTexture(this.scene, 'sea_body', drawSeaBody);
    const image = this.scene.add.tileSprite(x, y, width, height, key).setOrigin(0).setDepth(depth);
    this.bodies.push(image);
    return image;
  }
  private addWave(x: number, y: number, width: number, wave: { depth: number; speed: number; phase: number }) {
    const { depth, speed, phase } = wave;
    const key = ensureTexture(this.scene, 'sea_wave_' + phase, () => drawWaves(phase * 1.7));
    const image = this.scene.add
      .tileSprite(x, y - 4, width, WAVE_HEIGHT, key)
      .setOrigin(0)
      .setDepth(depth);
    this.waves.push({ image, speed, phase });
    return image;
  }

  update(dt: number) {
    if (this.surfaceY === null) return;
    const { clock } = this.scene;
    for (const { image, speed, phase } of this.waves) {
      image.tilePositionX = clock * speed;
      image.y = this.surfaceY - 4 + Math.sin(clock * 1.3 + phase * 2) * 1.2;
    }
    this.splashFeet(dt, this.surfaceY);
  }
  /** Chạy trong nước nông thì nước bắn lên dưới chân. */
  private splashFeet(dt: number, surfaceY: number) {
    const { playerX, playerY, effects, gameState } = this.scene;
    const { vx, onGround } = gameState.motion;
    if (playerY <= surfaceY || !onGround || Math.abs(vx) < SPLASH_SPEED || Math.random() > dt * 22) return;
    effects.sprite('dot', playerX - Math.sign(vx) * 4, surfaceY, {
      tint: 0xe4fbff,
      vx: -vx * 0.3 + (Math.random() - 0.5) * 50,
      vy: -50 - Math.random() * 50,
      gravity: 320,
      duration: 0.4,
      scale: 0.7,
      depth: 38,
    });
  }
}

/** Những đoạn mà mặt đất chìm dưới mặt nước, tính bằng điểm ảnh. */
function openWater(tiles: MapDef['tiles'], surfaceY: number): [from: number, to: number][] {
  const row = Math.floor(surfaceY / TILE);
  const spans: [number, number][] = [];
  let from = -1;
  for (let column = 0; column <= tiles.w; column++) {
    const isOpen = column < tiles.w && tileAt(tiles, column, row) !== SOLID;
    if (isOpen && from < 0) {
      from = column;
    } else if (!isOpen && from >= 0) {
      spans.push([from * TILE, column * TILE]);
      from = -1;
    }
  }
  return spans;
}
