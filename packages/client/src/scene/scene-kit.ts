/** Đồ nghề chung của cảnh chơi: nhãn chữ, bóng đổ, nạp hình vào kho ảnh của Phaser. */
import * as Phaser from 'phaser';
import { EMPTY, TILE, tileAt } from '@ctl/shared';
import type { TileMap } from '@ctl/shared';
import { frameOrigin } from '../art/drawing/atlas';
import type { Atlas } from '../art/drawing/atlas';
import { particleTexture } from './texture-keys';
import type { WorldScene } from './world-scene';

export type SceneImage = Phaser.GameObjects.Image;
export type SceneLabel = Phaser.GameObjects.Text;
const LABEL_FONT = 'Grenze, serif';
/** Bóng đổ mất hẳn khi cách mặt đất nhiều hơn ngần này ô. */
const MAX_SHADOW_DROP = 9;

export const tileCenterX = (column: number) => column * TILE + TILE / 2;
/** Lấy phần dư luôn dương, dùng để cho hình chạy vòng tròn. */
export const wrap = (value: number, size: number) => ((value % size) + size) % size;
/** Khung hình của một hoạt ảnh lặp. */
export const loopFrame = (time: number, frameTime: number, frameCount: number) =>
  Math.floor(time / frameTime) % frameCount;

/**
 * Nạp một tấm vào kho. Không dùng addCanvas của Phaser: nó giữ thêm một bản sao mọi điểm ảnh phòng khi vẽ đè,
 * mà hình ở đây vẽ xong là thôi, nên chỉ tốn gấp đôi bộ nhớ.
 */
function addTexture({ textures }: Phaser.Scene, key: string, canvas: HTMLCanvasElement) {
  const { width, height } = canvas;
  const texture = textures.create(key, canvas, width, height)!;
  texture.add('__BASE', 0, 0, 0, width, height);
  return texture;
}
/** Bỏ một tấm khỏi kho. Thu tấm vẽ về cỡ 0 để trả bộ nhớ ngay, không chờ trình duyệt dọn: Safari để dồn là sập trang. */
export function dropTexture({ textures }: Phaser.Scene, key: string) {
  if (!textures.exists(key)) return;
  const canvases = textures.get(key).source.map(({ image }) => image);
  textures.remove(key);
  for (const canvas of canvases) {
    if (canvas instanceof HTMLCanvasElement) {
      canvas.width = canvas.height = 0;
    }
  }
}
/** Vẽ một lần rồi dùng lại: nạp ảnh vào kho nếu chưa có, trả về khóa. */
export function ensureTexture(scene: Phaser.Scene, key: string, draw: () => HTMLCanvasElement) {
  if (!scene.textures.exists(key)) {
    addTexture(scene, key, draw());
  }
  return key;
}
/** Nạp một tấm nhiều khung hình, mỗi khung đánh số từ 0. */
export function ensureAtlasTexture(scene: Phaser.Scene, key: string, atlas: Atlas) {
  if (scene.textures.exists(key)) return key;
  const texture = addTexture(scene, key, atlas.canvas);
  for (let i = 0; i < atlas.frameCount; i++) {
    const origin = frameOrigin(atlas, i);
    texture.add(i, 0, origin.x, origin.y, atlas.w, atlas.h);
  }
  return key;
}

/** Chữ được vẽ ở đúng độ phân giải màn hình rồi thu lại, nên nét ở mọi mức phóng. */
export function createLabel(scene: WorldScene, text: string, size: number, color: string, stroke = '#17131f') {
  return scene.add
    .text(0, 0, text, {
      fontFamily: LABEL_FONT,
      fontSize: `${size * scene.zoom}px`,
      fontStyle: '600',
      color,
      stroke,
      strokeThickness: Math.max(2, scene.zoom * 1.1),
    })
    .setScale(1 / scene.zoom)
    .setOrigin(0.5, 1);
}

export const createShadow = (scene: Phaser.Scene) =>
  scene.add.image(0, 0, particleTexture('shadow')).setDepth(9).setVisible(false);

/** Bóng đổ xuống mặt đất gần nhất bên dưới, càng cao càng nhỏ và nhạt. */
export function placeShadow(shadow: SceneImage, tiles: TileMap, x: number, y: number, width: number) {
  const groundY = groundBelow(tiles, x, y);
  shadow.setVisible(groundY !== null);
  if (groundY === null) return;
  const fade = Math.max(0.3, 1 - (groundY - y) / 150);
  shadow
    .setPosition(x, groundY + 0.5)
    .setScale((width / 24) * fade, fade)
    .setAlpha(0.34 * fade);
}

/** Độ cao mặt đất đầu tiên bên dưới một điểm, null nếu bên dưới là vực. */
export function groundBelow(tiles: TileMap, x: number, y: number): number | null {
  const column = Math.floor(x / TILE);
  const firstRow = Math.max(0, Math.ceil((y - 3) / TILE));
  for (let row = firstRow; row < Math.min(tiles.h, firstRow + MAX_SHADOW_DROP); row++) {
    if (tileAt(tiles, column, row) !== EMPTY) return row * TILE;
  }
  return null;
}

/** Để lại một bản sao mờ dần của hình, dùng cho tàn ảnh khi lướt nhanh. */
export function leaveGhost(
  scene: Phaser.Scene,
  source: SceneImage,
  { tint, depth, alpha, duration }: { tint: number; depth: number; alpha: number; duration: number },
) {
  const ghost = scene.add
    .image(source.x, source.y, source.texture.key, source.frame.name)
    .setOrigin(source.originX, source.originY)
    .setScale(source.scaleX, source.scaleY)
    .setDepth(depth)
    .setTint(tint)
    .setTintMode(Phaser.TintModes.FILL)
    .setAlpha(alpha);
  scene.tweens.add({ targets: ghost, alpha: 0, duration, onComplete: () => ghost.destroy() });
}

export const randomAngle = () => Math.random() * Math.PI * 2;
