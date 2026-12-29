import { isHiding, TILE } from '@ctl/shared';
import type { Game, MapDef, MapId } from '@ctl/shared';
import type { App } from '../../app/app';
import { h } from '../dom';
import { setText } from './live-dom';

const WIDTH = 150;
const HEIGHT = 74;
/** Mỗi ô đất rộng mấy điểm ảnh trên bản đồ nhỏ. */
const TILE_PIXELS = 2;
const PIXELS_PER_UNIT = TILE_PIXELS / TILE;
const BLINK_MS = 350;

/** Bản đồ nhỏ góc phải: địa hình, quái, cổng, bạn chơi và đích đến. */
export class Minimap {
  readonly element: HTMLElement;
  private canvas = h<HTMLCanvasElement>('canvas', { width: WIDTH, height: HEIGHT });
  private context = this.canvas.getContext('2d')!;
  private label = h('span');
  private terrain: HTMLCanvasElement | null = null;
  private terrainMapId: MapId | null = null;
  /** Góc trái trên của phần địa hình đang hiện. */
  private offsetX = 0;
  private offsetY = 0;

  constructor(
    private app: App,
    onClick: () => void,
  ) {
    this.element = h('div.minimap', { onclick: onClick }, this.canvas, this.label);
  }

  update(game: Game) {
    const { map, motion } = game;
    if (this.terrainMapId !== map.id) {
      this.terrainMapId = map.id;
      this.terrain = drawTerrain(map);
    }
    this.scrollTo(motion.x * PIXELS_PER_UNIT, motion.y * PIXELS_PER_UNIT);
    this.context.clearRect(0, 0, WIDTH, HEIGHT);
    this.context.drawImage(this.terrain!, -this.offsetX, -this.offsetY);
    this.drawMobs(game);
    this.drawLandmarks(map);
    this.drawOtherPlayers();
    this.drawDot(motion.x, motion.y, '#ffffff', 4);
    this.updateLabel(game);
  }

  /** Giữ người chơi ở giữa, bản đồ thấp hơn khung thì dồn xuống đáy. */
  private scrollTo(playerX: number, playerY: number) {
    const { width, height } = this.terrain!;
    this.offsetX = Math.max(0, Math.min(width - WIDTH, playerX - WIDTH / 2));
    this.offsetY = height < HEIGHT ? height - HEIGHT : Math.max(0, Math.min(height - HEIGHT, playerY - HEIGHT / 2));
  }

  private drawDot(x: number, y: number, color: string, size: number) {
    this.context.fillStyle = color;
    this.context.fillRect(
      Math.round(x * PIXELS_PER_UNIT - this.offsetX - size / 2),
      Math.round(y * PIXELS_PER_UNIT - this.offsetY - size),
      size,
      size,
    );
  }

  private drawMobs(game: Game) {
    for (const mob of game.mobs) {
      if (!game.isMobActive(mob) || mob.type === 'moc_nhan') continue;
      const { x, y } = mob.body;
      // Tả Sứ đang giả làm đồ vật thì chấm của hắn phải y như đồ giả
      if (!isHiding(mob) && (mob.rank === 2 || mob.def.boss)) {
        this.drawDot(x, y, '#ff5a30', 6);
      } else if (mob.rank === 1) {
        this.drawDot(x, y, '#ffb84d', 4);
      } else {
        this.drawDot(x, y, '#e0605a', 2);
      }
    }
  }

  private drawLandmarks(map: MapDef) {
    for (const { x, y } of map.portals) {
      this.drawDot(x * TILE, y * TILE, '#8ad8ff', 4);
    }
    for (const { kind, x, y } of map.props) {
      if (kind === 'board') {
        this.drawDot(x * TILE, y * TILE, '#c9a070', 3);
      }
    }
    const { waypoint } = this.app;
    const isBlinkOn = Math.floor(performance.now() / BLINK_MS) % 2 === 1;
    if (waypoint && isBlinkOn) {
      this.drawDot(waypoint.x * TILE, waypoint.y * TILE, '#ffd24a', 5);
    }
  }

  private drawOtherPlayers() {
    const game = this.app.link?.game;
    if (!game) return;
    for (const { x, y, partyId } of game.remotePlayers.values()) {
      const isPartyMate = !!partyId && partyId === game.partyId;
      this.drawDot(x, y, isPartyMate ? '#7dff9a' : '#a9c8ff', 3);
    }
  }

  private updateLabel({ map, tribulation, dungeonView }: Game) {
    const { link } = this.app;
    const isShared = link?.game && !tribulation && !dungeonView;
    setText(this.label, isShared ? `${map.name}, khu ${link.zoneNumber}` : map.name);
  }
}

function drawTerrain({ tiles }: MapDef) {
  const canvas = document.createElement('canvas');
  canvas.width = tiles.w * TILE_PIXELS;
  canvas.height = tiles.h * TILE_PIXELS;
  const context = canvas.getContext('2d')!;
  tiles.cells.forEach((cell, index) => {
    if (!cell) return;
    const isSolid = cell === 1;
    const column = index % tiles.w;
    const row = Math.floor(index / tiles.w);
    context.fillStyle = isSolid ? '#8a6238' : '#e2c88c';
    context.fillRect(column * TILE_PIXELS, row * TILE_PIXELS, TILE_PIXELS, isSolid ? TILE_PIXELS : 1);
  });
  return canvas;
}
