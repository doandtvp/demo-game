import { EMPTY, SOLID, TILE, tileAt } from '@ctl/shared';
import type { MapDef, TileMap } from '@ctl/shared';
import type { TreePlacement } from '../art/environment/map-canvas';
import { bakeMap } from '../art/environment/map-painter';
import { PALETTES } from '../art/environment/palettes';
import { bakeTreeSway, TREE_SWAY_FRAMES } from '../art/environment/trees';
import { parseHexColor } from '../effects/colors';
import { isTouch } from '../input/controls';
import { ensureTexture, wrap } from './scene-kit';
import type { SceneImage } from './scene-kit';
import { effectTexture } from './texture-keys';
import type { WorldScene } from './world-scene';

/** Mặt đất, cây và cỏ của bản đồ. Đất vẽ sẵn thành một tấm lớn; cây và cỏ rung theo gió. */
const MAX_GRASS = 260;
/** Cỏ chỉ mọc ở những ô có số ngẫu nhiên lớn hơn mức này. */
const GRASS_THRESHOLD = 0.42;
const GRASS_SWAY_FRAMES = 12;
const GRASS_BENT_LEFT = 12;
const GRASS_BENT_RIGHT = 13;
const BARE_THEMES: MapDef['theme'][] = ['cave', 'storm', 'crystal', 'sect', 'harbor', 'sea', 'abyss'];
/** Điện thoại: phần đất nối thêm bên dưới, che chỗ các nút bấm. */
const FLOOR_STRIP_HEIGHT = 64;
const FLOOR_STRIP_COUNT = 4;

interface Grass {
  image: SceneImage;
  x: number;
  y: number;
  phase: number;
  bend: number;
}

export class Ground {
  private images: SceneImage[] = [];
  private trees: { image: SceneImage; phase: number }[] = [];
  private grass: Grass[] = [];
  private treesByMap = new Map<string, TreePlacement[]>();
  constructor(private scene: WorldScene) {}

  /** Cảnh đổi mà đất giữ nguyên thì `map` là bản đồ cũ với `theme` khác. */
  build(map: MapDef) {
    this.destroy();
    const key = groundTexture(map);
    this.bake(map);
    if (isTouch) {
      for (let i = 0; i < FLOOR_STRIP_COUNT; i++) {
        this.addLayer(key + '_s', 0, map.tiles.h * TILE + i * FLOOR_STRIP_HEIGHT);
      }
    }
    this.addLayer(key + '_b', 0);
    this.addLayer(key + '_f', 4);
    this.plantTrees(map);
    this.plantGrass(map);
  }
  /** Giao một hình cho mặt đất giữ hộ (xác quái), xóa cùng bản đồ. */
  adopt(image: SceneImage) {
    this.images.push(image);
  }
  private destroy() {
    for (const image of [
      ...this.images,
      ...this.trees.map(tree => tree.image),
      ...this.grass.map(tuft => tuft.image),
    ]) {
      image.destroy();
    }
    this.images = [];
    this.trees = [];
    this.grass = [];
  }
  private addLayer(key: string, depth: number, y = 0) {
    this.images.push(this.scene.add.image(0, y, key).setOrigin(0).setDepth(depth));
  }
  private bake(map: MapDef) {
    const { scene } = this;
    const key = groundTexture(map);
    for (const layer of ['_b', '_f', '_s']) {
      scene.sceneryTextures.markUsed(key + layer);
    }
    if (scene.textures.exists(key + '_b')) return;
    const { back, front, trees } = bakeMap(map);
    ensureTexture(scene, key + '_b', () => back);
    ensureTexture(scene, key + '_f', () => front);
    if (isTouch) {
      ensureTexture(scene, key + '_s', () => drawFloorStrip(back, front));
    }
    this.treesByMap.set(key, trees);
  }
  private plantTrees(map: MapDef) {
    for (const { kind, seed, x, y } of this.treesByMap.get(groundTexture(map))!) {
      const key = this.scene.sceneryTextures.markUsed(`tree_${kind}_${seed}`);
      if (!this.scene.textures.exists(key)) {
        const sheet = bakeTreeSway(kind, seed);
        const texture = this.scene.textures.get(ensureTexture(this.scene, key, () => sheet.canvas));
        for (let i = 0; i < TREE_SWAY_FRAMES; i++) {
          texture.add(i, 0, i * sheet.w, 0, sheet.w, sheet.h);
        }
      }
      const image = this.scene.add.image(x, y, key, 0).setOrigin(0.5, 1).setDepth(1);
      this.trees.push({ image, phase: x * 0.013 });
    }
  }
  /** Cỏ mọc trên mặt đất trống. Vị trí tính từ tọa độ nên lần nào vào cũng giống nhau. */
  private plantGrass(map: MapDef) {
    if (BARE_THEMES.includes(map.theme)) return;
    const { top, topLight } = PALETTES[map.theme];
    const darkTint = parseHexColor(top);
    const lightTint = parseHexColor(topLight);
    for (let column = 1; column < map.tiles.w - 1 && this.grass.length < MAX_GRASS; column++) {
      const row = surfaceRow(map.tiles, column);
      if (row === null) continue;
      const chance = Math.abs(Math.sin(column * 127.1 + row * 311.7) * 43758.5453) % 1;
      if (chance <= GRASS_THRESHOLD) continue;
      const x = column * TILE + chance * 14;
      const image = this.scene.add
        .image(x, row * TILE + 1, effectTexture('grass'), 0)
        .setOrigin(0.5, 1)
        .setTint(chance > 0.75 ? lightTint : darkTint)
        .setDepth(chance > 0.85 ? 34 : 7)
        .setScale(chance > 0.6 ? 1 : -0.85, 0.7 + chance * 0.45);
      this.grass.push({ image, x, y: row * TILE, phase: column * 0.21, bend: 0 });
    }
  }

  update(dt: number, gust: number) {
    const { clock, viewWidth, viewLeft } = this.scene;
    const isNearView = (x: number, margin: number) => Math.abs(x - viewLeft - viewWidth / 2) < viewWidth / 2 + margin;
    for (const { image, phase } of this.trees) {
      if (!isNearView(image.x, 110)) continue;
      const cycle = wrap(clock * 0.3 + phase + gust * 0.05, 1);
      image.setFrame(Math.floor(cycle * TREE_SWAY_FRAMES), false, false);
    }
    for (const tuft of this.grass) {
      const isVisible = isNearView(tuft.x, 14);
      if (tuft.image.visible !== isVisible) {
        tuft.image.setVisible(isVisible);
      }
      if (isVisible) {
        this.swayGrass(tuft, dt);
      }
    }
  }
  /** Rạp xuống khi có người chạy qua rồi từ từ đứng dậy. */
  private swayGrass(tuft: Grass, dt: number) {
    const { playerX, playerY, clock } = this.scene;
    const dx = tuft.x - playerX;
    const isTrodden = Math.abs(dx) < 9 && Math.abs(tuft.y - playerY) < 6;
    if (isTrodden && Math.abs(this.scene.gameState.motion.vx) > 20) {
      tuft.bend = dx < 0 ? -0.35 : 0.35;
    }
    tuft.bend = Math.abs(tuft.bend) < dt ? 0 : tuft.bend - Math.sign(tuft.bend) * dt;
    const swayFrame = Math.floor(wrap(clock * 0.55 - tuft.phase * 0.3, 1) * GRASS_SWAY_FRAMES);
    const frame = tuft.bend < 0 ? GRASS_BENT_LEFT : tuft.bend > 0 ? GRASS_BENT_RIGHT : swayFrame;
    tuft.image.setFrame(frame, false, false);
  }
}

const groundTexture = ({ id, theme }: MapDef) => `map_${id}_${theme}`;

/** Hàng đất đầu tiên có khoảng trống bên trên, tính từ trên xuống. */
function surfaceRow(tiles: TileMap, column: number): number | null {
  for (let row = 2; row < tiles.h; row++) {
    if (tileAt(tiles, column, row) === SOLID && tileAt(tiles, column, row - 1) === EMPTY) return row;
  }
  return null;
}

/** Lấy dải đất dưới cùng của bản đồ, soi gương để ghép nối tiếp xuống dưới. */
function drawFloorStrip(back: HTMLCanvasElement, front: HTMLCanvasElement) {
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d')!;
  const half = FLOOR_STRIP_HEIGHT / 2;
  const width = (canvas.width = back.width);
  const sourceY = back.height - half;
  canvas.height = FLOOR_STRIP_HEIGHT;
  for (const layer of [back, front]) {
    context.drawImage(layer, 0, sourceY, width, half, 0, half, width, half);
    context.save();
    context.scale(1, -1);
    context.drawImage(layer, 0, sourceY, width, half, 0, -half, width, half);
    context.restore();
  }
  return canvas;
}
