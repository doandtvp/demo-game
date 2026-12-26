import { MAPS, populate, Rng, TILE, World } from '@ctl/shared';
import type { MapId } from '@ctl/shared';
import { bakeMap } from '../../packages/client/src/art/environment/map-painter';
import { bakeTreeSway } from '../../packages/client/src/art/environment/trees';

/** Bản đồ dài nên cắt làm hai băng xếp chồng. */
const STRIP_COUNT = 2;
const SKY_COLOR = '#7a9ab0';

function drawMarkers(context: CanvasRenderingContext2D, mapId: MapId) {
  const map = MAPS[mapId];
  const world = new World(map, new Rng(3), true);
  populate(world);
  const drawBox = (color: string, x: number, y: number, w: number, h: number) => {
    context.fillStyle = color;
    context.fillRect(x, y, w, h);
    context.strokeRect(x, y, w, h);
  };
  for (const { body, rank } of world.mobs) {
    drawBox(rank === 2 ? '#ffd23a' : '#ff3a4a', body.x - body.w / 2, body.y - body.h, body.w, body.h);
  }
  for (const { x, y } of map.portals) {
    drawBox('#50e0ff', x * TILE, y * TILE - 40, TILE, 40);
  }
  for (const { x, y } of map.props) {
    drawBox('#ffffff', x * TILE + 3, y * TILE - 18, 10, 18);
  }
}

/** Thay cả trang bằng hình của bản đồ. */
export function run(mapId: MapId) {
  const { back, front, trees } = bakeMap(MAPS[mapId]);
  const stripWidth = back.width / STRIP_COUNT;
  document.body.replaceChildren();
  document.body.style.cssText = 'overflow: auto; height: auto; background: #222';
  for (let strip = 0; strip < STRIP_COUNT; strip++) {
    const canvas = document.createElement('canvas');
    canvas.width = stripWidth;
    canvas.height = back.height;
    canvas.style.cssText = 'width: 100%; display: block; margin-bottom: 5px';
    const context = canvas.getContext('2d')!;
    context.fillStyle = SKY_COLOR;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.translate(-stripWidth * strip, 0);
    context.drawImage(back, 0, 0);
    for (const { kind, seed, x, y } of trees) {
      const sway = bakeTreeSway(kind, seed);
      context.drawImage(sway.canvas, 0, 0, sway.w, sway.h, x - sway.w / 2, y - sway.h, sway.w, sway.h);
    }
    context.drawImage(front, 0, 0);
    drawMarkers(context, mapId);
    document.body.append(canvas);
  }
}
