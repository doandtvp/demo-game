/** Đồ nghề chung của cảnh chơi: nhãn chữ, bóng đổ, nạp hình vào kho ảnh của Phaser. */
import * as Phaser from 'phaser';
import { EMPTY, TILE, tileAt } from '@ctl/shared';
import type { TileMap } from '@ctl/shared';
import type { Atlas, AtlasFrame } from '../art/drawing/atlas';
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
function addTexture({ textures }: Phaser.Scene, key: string, canvas: HTMLCanvasElement, density = 1) {
  const { width: w, height: h } = canvas;
  const texture = textures.create(key, canvas, w, h)!;
  texture.source[0].resolution = density;
  addFrame(texture, '__BASE', { x: 0, y: 0, w, h, offsetX: 0, offsetY: 0 }, { w, h, density });
  return texture;
}
/**
 * Thêm một khung. Phaser tính cỡ và chỗ đặt hình theo số khai ở đây, nên khai bằng đơn vị game:
 * hình nét gấp mấy lần thì chỗ dùng nó vẫn đặt, phóng, xoay như cũ.
 */
function addFrame(
  texture: Phaser.Textures.Texture,
  name: string | number,
  { x, y, w, h, offsetX, offsetY }: AtlasFrame,
  whole: { w: number; h: number; density: number },
) {
  const inUnits = (pixels: number) => pixels / whole.density;
  texture
    .add(name, 0, x, y, w, h)!
    .setTrim(inUnits(whole.w), inUnits(whole.h), inUnits(offsetX), inUnits(offsetY), inUnits(w), inUnits(h));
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
export function ensureTexture(scene: Phaser.Scene, key: string, draw: () => HTMLCanvasElement, density = 1) {
  if (!scene.textures.exists(key)) {
    addTexture(scene, key, draw(), density);
  }
  return key;
}
/** Nạp một tấm nhiều khung hình, mỗi khung đánh số từ 0. */
export function ensureAtlasTexture(scene: Phaser.Scene, key: string, atlas: Atlas) {
  if (scene.textures.exists(key)) return key;
  const texture = addTexture(scene, key, atlas.canvas, atlas.density);
  atlas.frames.forEach((frame, index) => addFrame(texture, index, frame, atlas));
  return key;
}

/** Phần khung hình Phaser đang cắt để vẽ. Thư viện không khai kiểu cho trường này. */
interface CropState {
  u0: number;
  v0: number;
  u1: number;
  v1: number;
  x: number;
  y: number;
  width: number;
  height: number;
}
/**
 * Chỉ vẽ một phần khung hình, tính theo đơn vị game. Gọi lại sau mỗi lần đổi khung.
 * setCrop của Phaser lẫn lộn điểm ảnh với đơn vị game khi hình nét hơn bình thường, và co dần khi khung đã cắt phần trống.
 */
export function cropImage(image: SceneImage, x: number, y: number, width: number, height: number) {
  const { frame } = image;
  const { source, cutX, cutY } = frame;
  const { resolution: density } = source;
  const left = Math.max(frame.x, x);
  const top = Math.max(frame.y, y);
  const right = Math.max(left, Math.min(frame.x + frame.width, x + width));
  const bottom = Math.max(top, Math.min(frame.y + frame.height, y + height));
  const pixelX = cutX + (left - frame.x) * density;
  const pixelY = cutY + (top - frame.y) * density;
  const [cutWidth, cutHeight] = [(right - left) * density, (bottom - top) * density];
  const crop: CropState = {
    u0: pixelX / source.width,
    v0: 1 - pixelY / source.height,
    u1: (pixelX + cutWidth) / source.width,
    v1: 1 - (pixelY + cutHeight) / source.height,
    x: left,
    y: top,
    width: cutWidth,
    height: cutHeight,
  };
  Object.assign((image as unknown as { _crop: CropState })._crop, crop);
  image.isCropped = true;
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
