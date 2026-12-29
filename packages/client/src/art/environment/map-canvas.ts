import { SOLID, tileAt } from '@ctl/shared';
import type { MapDef } from '@ctl/shared';
import { seededRandom } from '../drawing/math';
import type { RandomFn } from '../drawing/math';
import { PixelCanvas } from '../drawing/pixel-canvas';
import { isLandTheme, PALETTES } from './palettes';
import type { LandTheme, Palette } from './palettes';
import type { TreeKind } from './trees';

export const TILE_PIXELS = 16;

export interface TreePlacement {
  kind: TreeKind;
  seed: number;
  x: number;
  y: number;
}

const GRASSY_THEMES: MapDef['theme'][] = ['village', 'field', 'bamboo', 'clouds', 'maple', 'isle', 'memory'];

/** Bản đồ đang được vẽ: hai lớp ảnh trước và sau nhân vật, cùng vài câu hỏi về địa hình. */
export class MapCanvas {
  readonly palette: Palette;
  readonly back: PixelCanvas;
  readonly front: PixelCanvas;
  /** Mọi thứ ngẫu nhiên đều lấy từ đây nên cùng một bản đồ lúc nào cũng ra cùng một hình. */
  readonly random: RandomFn;
  readonly land: LandTheme | null;
  readonly isGrassy: boolean;
  /** Cây không nướng vào ảnh mà trả về riêng để đung đưa. */
  readonly trees: TreePlacement[] = [];

  constructor(readonly map: MapDef) {
    const { tiles, theme, id } = map;
    this.palette = PALETTES[theme];
    this.back = new PixelCanvas(tiles.w * TILE_PIXELS, tiles.h * TILE_PIXELS);
    this.front = new PixelCanvas(tiles.w * TILE_PIXELS, tiles.h * TILE_PIXELS);
    this.random = seededRandom(id.length * 991 + tiles.w);
    this.land = isLandTheme(theme) ? theme : null;
    this.isGrassy = GRASSY_THEMES.includes(theme);
  }

  tile(x: number, y: number) {
    return tileAt(this.map.tiles, x, y);
  }

  /** Hàng gạch đất đầu tiên tính từ trên xuống ở cột x, không có thì -1. */
  groundRow(x: number) {
    for (let y = 1; y < this.map.tiles.h; y++) {
      if (this.tile(x, y) === SOLID) return y;
    }
    return -1;
  }

  /** Quanh cột x đã có người, cổng hay đồ vật thì đừng bày thêm gì che mất. */
  isBusy(x: number, distance: number) {
    const { npcs, portals, props } = this.map;
    return [...npcs, ...portals, ...props].some(object => Math.abs(object.x - x) < distance);
  }

  /** x, y là chỗ gốc cây, tính bằng điểm ảnh. */
  plantTree(kind: TreeKind, seed: number, x: number, y: number) {
    this.trees.push({ kind, seed: Math.floor(seed) % 3, x: Math.round(x), y: Math.round(y) + 2 });
  }
}

/** Đặt một hình đứng trên mặt đất: x là giữa hình, y là chân, sink là phần lún xuống đất. */
export function placeSprite(layer: PixelCanvas, sprite: PixelCanvas, x: number, y: number, sink = 2) {
  layer.context.drawImage(sprite.canvas, Math.round(x - sprite.w / 2), Math.round(y - sprite.h + sink));
}
