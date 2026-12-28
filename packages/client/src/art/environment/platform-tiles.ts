import { ONE_WAY } from '@ctl/shared';
import { mixHex } from '../drawing/colors';
import { isleGround } from './isle';
import { TILE_PIXELS } from './map-canvas';
import type { MapCanvas } from './map-canvas';

/** Một ô bậc nhảy: x, y theo ô, left và top theo điểm ảnh, ends là đang ở đầu trái hay đầu phải của bậc. */
interface PlatformTile {
  x: number;
  left: number;
  top: number;
  ends: { left: boolean; right: boolean };
}

/** Vẽ một ô bậc nhảy xuyên được từ dưới lên, kiểu dáng theo vùng đất. */
export function paintPlatformTile(canvas: MapCanvas, x: number, y: number) {
  const { front, palette, map } = canvas;
  const ends = { left: canvas.tile(x - 1, y) !== ONE_WAY, right: canvas.tile(x + 1, y) !== ONE_WAY };
  const tile = { x, left: x * TILE_PIXELS, top: y * TILE_PIXELS, ends };
  if (map.theme === 'bamboo') {
    paintBambooRaft(canvas, tile);
  } else if (map.theme === 'sect') {
    paintLacqueredBeam(canvas, tile);
  } else if (map.theme === 'crystal') {
    paintCrystalLedge(canvas, tile);
  } else if (canvas.isGrassy && map.theme !== 'village' && !isWooden(canvas, x, y)) {
    paintGrassyLedge(canvas, tile);
  } else {
    paintPlank(canvas, tile);
  }
  if (ends.left) {
    front.rect(tile.left, tile.top, 1, 8, palette.platformDark);
  }
  if (ends.right) {
    front.rect(tile.left + 15, tile.top, 1, 8, palette.platformDark);
  }
}

/** Trên thuyền, trong bụng cá và quanh hải đăng thì bậc nhảy là ván gỗ, không có cỏ mọc. */
const isWooden = ({ map }: MapCanvas, x: number, y: number) => map.theme === 'isle' && isleGround(map, x, y) !== 'moss';

function paintBambooRaft({ front, palette }: MapCanvas, { x, left, top, ends }: PlatformTile) {
  for (let row = 0; row < 2; row++) {
    const y = top + row * 4;
    front
      .rect(left, y, 16, 4, row ? palette.platform : mixHex(palette.platform, palette.platformLight, 0.5))
      .rect(left, y, 16, 1, palette.platformLight)
      .rect(left + ((x * 7 + row * 5) % 13), y, 1, 4, palette.platformDark);
  }
  front.rect(left, top + 8, 16, 1, palette.platformDark);
  if (ends.left || ends.right) {
    front.rect(left + (ends.left ? 3 : 10), top - 1, 2, 10, '#d8c090');
  }
}

function paintLacqueredBeam({ front, palette }: MapCanvas, { left, top, ends }: PlatformTile) {
  front
    .rect(left, top, 16, 7, palette.platform)
    .rect(left, top, 16, 1, palette.platformLight)
    .rect(left, top + 1, 16, 1, '#d8685a')
    .rect(left, top + 6, 16, 1, palette.platformDark)
    .rect(left + 6, top + 3, 4, 2, palette.platformLight);
  if (ends.left || ends.right) {
    const capX = left + (ends.left ? 0 : 13);
    front.rect(capX, top - 1, 3, 10, '#e8bc54').rect(capX, top - 1, 1, 10, '#fff0b8');
  }
}

function paintCrystalLedge({ front, palette }: MapCanvas, { x, left, top }: PlatformTile) {
  const shardX = left + ((x * 5) % 9);
  const shardTip = top + 11 + ((x * 3) % 6);
  front
    .rect(left, top, 16, 6, palette.platform)
    .rect(left, top, 16, 1, palette.platformLight)
    .rect(left, top + 5, 16, 2, palette.platformDark)
    .triangle(shardX, top + 7, shardX + 6, top + 7, shardX + 3, shardTip, palette.platform);
}

function paintGrassyLedge({ front, palette, random }: MapCanvas, { x, left, top }: PlatformTile) {
  front
    .rect(left, top, 16, 8, palette.platform)
    .rect(left, top + 7, 16, 2, palette.platformDark)
    .rect(left, top, 16, 3, palette.top)
    .rect(left, top, 16, 1, palette.topLight)
    .rect(left + ((x * 5) % 11), top + 3, 3, 2, palette.top);
  if (random() < 0.5) {
    front.rect(left + random() * 12, top + 9, 1, 3 + random() * 6, palette.top);
  }
}

function paintPlank({ front, palette }: MapCanvas, { x, left, top }: PlatformTile) {
  front
    .rect(left, top, 16, 6, palette.platform)
    .rect(left, top, 16, 1, palette.platformLight)
    .rect(left, top + 5, 16, 1, palette.platformDark)
    .rect(left + ((x * 5) % 14), top + 2, 2, 1, palette.platformDark);
}
